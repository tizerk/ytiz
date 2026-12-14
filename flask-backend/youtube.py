import http.client
import ipaddress
import json
import logging
import os
import re
import shutil
import socket
import ssl
import subprocess
import uuid
from urllib.parse import urljoin, urlparse

import yt_dlp
from mutagen.flac import FLAC
from mutagen.id3 import ID3, ID3NoHeaderError, TIT2, TPE1
from mutagen.mp4 import MP4
from yt_dlp.networking.impersonate import ImpersonateTarget

logger = logging.getLogger(__name__)

BANDCAMP_IMPERSONATE_TARGET = ImpersonateTarget.from_str("firefox")
FORBIDDEN_FILENAME_CHARS_RE = re.compile(r'[<>:"/\\|?*\x00-\x1f\x7f]')

ALLOWED_EXTRACTORS = [
    "soundcloud",
    "tiktok",
    "vm.tiktok",
    "twitter",
    "twitter:shortener",
    "bandcamp",
]
ALLOWED_FORMATS = frozenset({"mp3", "m4a", "flac"})
ALLOWED_QUALITIES = frozenset({"32", "64", "128", "192", "256"})
MAX_DURATION_SECONDS = 3600
MAX_TRIM_SECONDS = 300
MAX_REDIRECTS = 5

TEMP_ROOT = os.path.realpath(
    os.path.join(os.path.dirname(os.path.abspath(__file__)), "temp_jobs")
)
JOB_ID_RE = re.compile(r"^[0-9a-f]{32}$")
INTERNAL_JOB_FILES = frozenset({"info.json", "cookies.txt"})

ERR_OK = 0
ERR_UNSUPPORTED = 1
ERR_TOO_LONG = 2
ERR_GEOBLOCKED = 3
ERR_PRIVATE = 4
ERR_COPYRIGHT = 5
ERR_INVALID_TIMECODE = 6
ERR_TRIM_TOO_LONG = 7
ERR_DRM = 8
ERR_INVALID_OPTION = 9
ERR_BOT_BLOCKED = 10
ERR_LIVE = 11


def is_valid_job_id(job_id):
    return isinstance(job_id, str) and bool(JOB_ID_RE.match(job_id))


def get_job_dir(job_id):
    if not is_valid_job_id(job_id):
        raise ValueError("Invalid job ID")
    candidate = os.path.realpath(os.path.join(TEMP_ROOT, job_id))
    if not candidate.startswith(TEMP_ROOT + os.sep):
        raise ValueError("Resolved job directory escapes TEMP_ROOT")
    return candidate


def cleanup_job(job_id):
    try:
        job_dir = get_job_dir(job_id)
    except ValueError:
        return False
    if os.path.isdir(job_dir):
        shutil.rmtree(job_dir)
    return True


def cleanup_stale_jobs():
    os.makedirs(TEMP_ROOT, exist_ok=True)
    for entry in os.listdir(TEMP_ROOT):
        entry_path = os.path.realpath(os.path.join(TEMP_ROOT, entry))
        if not entry_path.startswith(TEMP_ROOT + os.sep):
            continue
        try:
            if os.path.isdir(entry_path):
                shutil.rmtree(entry_path)
            else:
                os.unlink(entry_path)
        except OSError as error:
            logger.warning("Error deleting stale temp entry %s: %s", entry_path, error)

    # Remove any legacy temporary_* directories left over from older versions
    backend_root = os.path.dirname(os.path.abspath(__file__))
    for entry in os.listdir(backend_root):
        if entry.startswith("temporary_"):
            legacy_path = os.path.join(backend_root, entry)
            if os.path.isdir(legacy_path):
                try:
                    shutil.rmtree(legacy_path)
                except OSError as error:
                    logger.warning(
                        "Error deleting legacy temp dir %s: %s", legacy_path, error
                    )


def resolve_job_output_file(job_id):
    job_dir = get_job_dir(job_id)
    if not os.path.isdir(job_dir):
        return None, None
    for entry in sorted(os.listdir(job_dir)):
        if entry in INTERNAL_JOB_FILES or entry.endswith(".part"):
            continue
        candidate = os.path.realpath(os.path.join(job_dir, entry))
        if not candidate.startswith(job_dir + os.sep):
            continue
        if os.path.isfile(candidate):
            return candidate, os.path.basename(candidate)
    return None, None


def validate_url(link):
    if not isinstance(link, str):
        return False
    link = link.strip()
    if not link:
        return False
    parsed = urlparse(link)
    return parsed.scheme in ("http", "https") and bool(parsed.hostname)


def _assert_public_host(hostname):
    infos = socket.getaddrinfo(hostname, None, type=socket.SOCK_STREAM)
    if not infos:
        raise ValueError(f"Could not resolve host: {hostname}")
    for info in infos:
        addr = info[4][0]
        if not ipaddress.ip_address(addr).is_global:
            raise ValueError(f"Blocked non-public IP address for host: {hostname}")


def _is_soundcloud_host(hostname):
    if not hostname:
        return False
    host = hostname.lower()
    return host == "soundcloud.com" or host.endswith(".soundcloud.com")


def resolve_soundcloud_short_url(url):
    """Safely resolve on.soundcloud.com short links without enabling yt-dlp's generic extractor."""
    parsed = urlparse(url)
    if (parsed.hostname or "").lower() != "on.soundcloud.com":
        return url

    current_url = url
    ssl_context = ssl.create_default_context()
    for _ in range(MAX_REDIRECTS):
        current = urlparse(current_url)
        if current.scheme not in ("http", "https") or not _is_soundcloud_host(
            current.hostname
        ):
            raise ValueError("Short URL redirected outside soundcloud.com")
        _assert_public_host(current.hostname)

        port = current.port or (443 if current.scheme == "https" else 80)
        path = current.path or "/"
        if current.query:
            path = f"{path}?{current.query}"

        conn_cls = (
            http.client.HTTPSConnection
            if current.scheme == "https"
            else http.client.HTTPConnection
        )
        conn_kwargs = {"timeout": 10}
        if current.scheme == "https":
            conn_kwargs["context"] = ssl_context

        conn = conn_cls(current.hostname, port, **conn_kwargs)
        try:
            conn.request("HEAD", path, headers={"User-Agent": "Mozilla/5.0"})
            resp = conn.getresponse()
            location = resp.getheader("Location")
            if resp.status in (301, 302, 303, 307, 308) and location:
                current_url = urljoin(current_url, location)
                continue
            final_host = (current.hostname or "").lower()
            if final_host != "on.soundcloud.com" and _is_soundcloud_host(final_host):
                return current_url
            raise ValueError(
                f"Unexpected response resolving SoundCloud short URL: HTTP {resp.status}"
            )
        finally:
            conn.close()

    raise ValueError("Too many redirects resolving SoundCloud short URL")


def validate_timecodes(start_time, end_time, duration, require_trim=False):
    if start_time < 0 or end_time < 0:
        return ERR_INVALID_TIMECODE, end_time

    if duration is None:
        if require_trim or start_time > 0 or end_time > 0:
            return ERR_INVALID_TIMECODE, end_time
        return ERR_OK, 0

    if duration > MAX_DURATION_SECONDS:
        return ERR_TOO_LONG, 0

    if start_time > duration or (duration > 0 and start_time == duration and (require_trim or end_time > 0)):
        return ERR_INVALID_TIMECODE, 0

    if end_time > duration:
        end_time = duration

    if start_time != 0 and end_time == 0:
        end_time = duration

    if require_trim and end_time == 0:
        end_time = duration

    if end_time > 0 and start_time >= end_time:
        return ERR_INVALID_TIMECODE, 0

    if end_time > 0 and (end_time - start_time) > MAX_TRIM_SECONDS:
        return ERR_TRIM_TOO_LONG, 0

    return ERR_OK, end_time


def _is_bandcamp_url(url):
    if not url:
        return False
    host = (urlparse(url).hostname or "").lower()
    return host == "bandcamp.com" or host.endswith(".bandcamp.com")


def _build_base_ydl_opts(job_dir, link=None):
    opts = {
        "outtmpl": os.path.join(job_dir, "%(title).150s.%(ext)s"),
        "format": "mp3/bestaudio/best",
        "noplaylist": True,
        "playlist_items": "0",
        "legacyserverconnect": True,
        "source_address": "0.0.0.0",
        "allowed_extractors": list(ALLOWED_EXTRACTORS),
        "cookiefile": os.path.join(job_dir, "cookies.txt"),
        "socket_timeout": 30,
    }
    if _is_bandcamp_url(link):
        opts["impersonate"] = BANDCAMP_IMPERSONATE_TARGET
    return opts


def _classify_error(exc):
    msg = str(exc)
    lower = msg.lower()
    logger.warning("yt-dlp extraction/download failed: %s", msg)
    if "in your country" in lower or "geoblock" in lower or "geo-restricted" in lower:
        return ERR_GEOBLOCKED
    if "private video" in lower or "private track" in lower or "this video is private" in lower:
        return ERR_PRIVATE
    if "due to a copyright claim" in lower:
        return ERR_COPYRIGHT
    if "drm" in lower:
        return ERR_DRM
    if (
        "client challenge" in lower
        or "too many requests" in lower
        or "http error 429" in lower
        or "captcha" in lower
    ):
        return ERR_BOT_BLOCKED
    return ERR_UNSUPPORTED


def _remove_internal_files(job_dir):
    for name in INTERNAL_JOB_FILES:
        path = os.path.join(job_dir, name)
        if os.path.exists(path):
            try:
                os.unlink(path)
            except OSError as error:
                logger.warning("Failed to remove internal file %s: %s", path, error)


def _sanitize_download_filename(raw_name, audio_format, fallback_name):
    if not isinstance(raw_name, str):
        return fallback_name
    cleaned = raw_name.replace("\\", "/").split("/")[-1]
    cleaned = FORBIDDEN_FILENAME_CHARS_RE.sub("", cleaned).strip(" .")
    if cleaned.lower().endswith(f".{audio_format.lower()}"):
        cleaned = cleaned[: -(len(audio_format) + 1)].strip(" .")
    cleaned = cleaned[:150].strip(" .")
    if not cleaned:
        return fallback_name
    candidate = f"{cleaned}.{audio_format}"
    if candidate in INTERNAL_JOB_FILES:
        return fallback_name
    return candidate


def _apply_custom_metadata(file_path, audio_format, custom_title=None, custom_artist=None):
    title = custom_title.strip()[:250] if isinstance(custom_title, str) else ""
    artist = custom_artist.strip()[:250] if isinstance(custom_artist, str) else ""
    if not title and not artist:
        return
    try:
        if audio_format == "mp3":
            try:
                tags = ID3(file_path)
            except ID3NoHeaderError:
                tags = ID3()
            if title:
                tags.setall("TIT2", [TIT2(encoding=3, text=title)])
            if artist:
                tags.setall("TPE1", [TPE1(encoding=3, text=artist)])
            tags.save(file_path)
        elif audio_format == "m4a":
            tags = MP4(file_path)
            if title:
                tags["\xa9nam"] = [title]
            if artist:
                tags["\xa9ART"] = [artist]
            tags.save()
        elif audio_format == "flac":
            tags = FLAC(file_path)
            if title:
                tags["title"] = title
            if artist:
                tags["artist"] = artist
            tags.save()
    except Exception as exc:
        logger.warning("Failed to apply custom metadata to %s: %s", file_path, exc)


def _save_cover_art(file_path, audio_format):
    try:
        if audio_format == "mp3":
            return [f for k, f in ID3(file_path).items() if k.startswith("APIC")]
        if audio_format == "m4a":
            return list(MP4(file_path).get("covr") or [])
        if audio_format == "flac":
            return list(FLAC(file_path).pictures)
    except Exception as exc:
        logger.warning("Failed to read cover art from %s: %s", file_path, exc)
    return None


def _restore_cover_art(file_path, audio_format, art):
    if not art:
        return
    try:
        if audio_format == "mp3":
            try:
                tags = ID3(file_path)
            except ID3NoHeaderError:
                tags = ID3()
            for frame in art:
                tags.add(frame)
            tags.save(file_path)
        elif audio_format == "m4a":
            tags = MP4(file_path)
            tags["covr"] = art
            tags.save()
        elif audio_format == "flac":
            tags = FLAC(file_path)
            for pic in art:
                tags.add_picture(pic)
            tags.save()
    except Exception as exc:
        logger.warning("Failed to restore cover art to %s: %s", file_path, exc)


def _trim_audio_file(file_path, job_dir, audio_format, quality, start_time, end_time, preserve_art):
    clip_duration = end_time - start_time
    if clip_duration <= 0:
        raise RuntimeError("Invalid trim duration")

    art = _save_cover_art(file_path, audio_format) if preserve_art else None
    trimmed_path = os.path.join(job_dir, f".trimmed.{audio_format}")

    if audio_format == "mp3":
        codec_args = ["-c:a", "libmp3lame", "-b:a", f"{quality}k"]
    elif audio_format == "m4a":
        codec_args = ["-c:a", "aac", "-b:a", f"{quality}k", "-movflags", "+faststart"]
    else:
        codec_args = ["-c:a", "flac"]

    cmd = [
        "ffmpeg",
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-ss",
        str(start_time),
        "-t",
        str(clip_duration),
        "-i",
        file_path,
        "-map",
        "0:a:0",
        "-map_metadata",
        "0",
        *codec_args,
        trimmed_path,
    ]
    try:
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=180)
        if result.returncode != 0:
            raise RuntimeError(f"ffmpeg trim failed: {result.stderr.strip()}")
        if not os.path.isfile(trimmed_path) or os.path.getsize(trimmed_path) == 0:
            raise RuntimeError("ffmpeg produced an empty trimmed file")
        os.replace(trimmed_path, file_path)
    finally:
        if os.path.exists(trimmed_path):
            try:
                os.unlink(trimmed_path)
            except OSError:
                pass

    if preserve_art and art:
        _restore_cover_art(file_path, audio_format, art)


def get_info(link, startTime, endTime, audio_format):
    if not validate_url(link) or audio_format not in ALLOWED_FORMATS:
        return "", "", "", "", "", ERR_INVALID_OPTION, 0, None

    link = link.strip()
    if startTime < 0 or endTime < 0 or (endTime > 0 and startTime >= endTime):
        return "", "", "", "", "", ERR_INVALID_TIMECODE, 0, None
    if endTime > 0 and (endTime - startTime) > MAX_TRIM_SECONDS:
        return "", "", "", "", "", ERR_TRIM_TOO_LONG, 0, None

    try:
        link = resolve_soundcloud_short_url(link)
    except Exception as exc:
        logger.warning("Failed to resolve short URL %s: %s", link, exc)
        return "", "", "", "", "", ERR_UNSUPPORTED, 0, None

    os.makedirs(TEMP_ROOT, exist_ok=True)
    job_id = uuid.uuid4().hex
    job_dir = get_job_dir(job_id)
    os.makedirs(job_dir, exist_ok=False)

    ydl_opts = _build_base_ydl_opts(job_dir, link=link)
    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            result = ydl.extract_info(link, download=False)
            if not isinstance(result, dict):
                cleanup_job(job_id)
                return "", "", "", "", "", ERR_UNSUPPORTED, 0, None
            if result.get("_type") in ("playlist", "multi_video") or "entries" in result:
                cleanup_job(job_id)
                return "", "", "", "", "", ERR_UNSUPPORTED, 0, None
            if result.get("is_live"):
                cleanup_job(job_id)
                return "", "", "", "", "", ERR_LIVE, 0, None

            duration = result.get("duration")
            err, resolved_end = validate_timecodes(startTime, endTime, duration)
            if err != ERR_OK:
                cleanup_job(job_id)
                return "", "", "", "", "", err, 0, None

            thumbnail = result.get("thumbnail") or ""
            title = result.get("title") or ""
            author = result.get("uploader") or ""
            prepared_base = os.path.splitext(ydl.prepare_filename(result))[0]
            filename = os.path.basename(f"{prepared_base}.{audio_format}")

            info_path = os.path.join(job_dir, "info.json")
            with open(info_path, "w", encoding="utf-8") as info_file:
                json.dump(ydl.sanitize_info(result), info_file)

        return thumbnail, title, author, filename, job_id, ERR_OK, resolved_end, duration
    except Exception as exc:
        cleanup_job(job_id)
        return "", "", "", "", "", _classify_error(exc), 0, None


def download_video(
    link,
    selectedQuality,
    metadata,
    job_id,
    trim,
    startTime,
    endTime,
    audio_format,
    custom_title=None,
    custom_artist=None,
    custom_filename=None,
):
    if (
        not validate_url(link)
        or audio_format not in ALLOWED_FORMATS
        or str(selectedQuality) not in ALLOWED_QUALITIES
        or not is_valid_job_id(job_id)
    ):
        return ERR_INVALID_OPTION, ""

    metadata = bool(metadata)
    trim = bool(trim)
    selectedQuality = str(selectedQuality)

    try:
        job_dir = get_job_dir(job_id)
    except ValueError:
        return ERR_INVALID_OPTION, ""

    info_path = os.path.join(job_dir, "info.json")
    if not os.path.isfile(info_path):
        logger.warning("Missing cached info.json for job %s (possible multi-machine mismatch)", job_id)
        return ERR_INVALID_OPTION, ""

    try:
        with open(info_path, "r", encoding="utf-8") as info_file:
            info_dict = json.load(info_file)
    except (OSError, json.JSONDecodeError) as exc:
        logger.warning("Failed to load cached info for job %s: %s", job_id, exc)
        cleanup_job(job_id)
        return ERR_INVALID_OPTION, ""

    if (
        not isinstance(info_dict, dict)
        or info_dict.get("_type") in ("playlist", "multi_video")
        or "entries" in info_dict
    ):
        cleanup_job(job_id)
        return ERR_UNSUPPORTED, ""
    if info_dict.get("is_live"):
        cleanup_job(job_id)
        return ERR_LIVE, ""

    err, resolved_end = validate_timecodes(
        startTime, endTime, info_dict.get("duration"), require_trim=trim
    )
    if err != ERR_OK:
        cleanup_job(job_id)
        return err, ""

    postprocessors = [
        {
            "key": "FFmpegExtractAudio",
            "preferredcodec": audio_format,
            "preferredquality": selectedQuality,
        }
    ]
    if metadata:
        postprocessors.append({"key": "FFmpegMetadata", "add_metadata": True})
        postprocessors.append({"key": "EmbedThumbnail"})

    ydl_opts = _build_base_ydl_opts(job_dir, link=link)
    ydl_opts["postprocessors"] = postprocessors
    if metadata:
        ydl_opts["writethumbnail"] = True

    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            ydl.process_ie_result(info_dict, download=True)
        _remove_internal_files(job_dir)
        output_path, actual_filename = resolve_job_output_file(job_id)
        if not output_path:
            cleanup_job(job_id)
            return ERR_UNSUPPORTED, ""
        duration = info_dict.get("duration")
        if trim and (
            startTime > 0 or (duration is not None and resolved_end < duration)
        ):
            _trim_audio_file(
                output_path,
                job_dir,
                audio_format,
                selectedQuality,
                startTime,
                resolved_end,
                preserve_art=metadata,
            )
        if metadata:
            _apply_custom_metadata(
                output_path,
                audio_format,
                custom_title=custom_title,
                custom_artist=custom_artist,
            )
        target_filename = _sanitize_download_filename(
            custom_filename, audio_format, actual_filename
        )
        if target_filename != actual_filename:
            target_path = os.path.realpath(os.path.join(job_dir, target_filename))
            if target_path.startswith(job_dir + os.sep):
                try:
                    os.replace(output_path, target_path)
                    actual_filename = target_filename
                except OSError as exc:
                    logger.warning(
                        "Failed to rename output file %s -> %s: %s",
                        output_path,
                        target_path,
                        exc,
                    )
        return ERR_OK, actual_filename
    except Exception as exc:
        cleanup_job(job_id)
        return _classify_error(exc), ""
