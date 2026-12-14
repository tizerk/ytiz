import logging
import math
import os
from urllib.parse import quote

from flask import Response, jsonify, request, stream_with_context

import youtube
from app import app

logger = logging.getLogger(__name__)

AUDIO_MIMETYPES = {
    ".mp3": "audio/mpeg",
    ".m4a": "audio/mp4",
    ".flac": "audio/flac",
}


def _parse_json_body():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return None, (jsonify({"error": "Error: Invalid JSON request body."}), 400)
    return data, None


def _parse_timecode(value):
    if isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        if not math.isfinite(value) or value < 0:
            return None
        return float(value)
    return None


def _error_response(err, url):
    if err == youtube.ERR_UNSUPPORTED:
        return jsonify({"error": f"Error: This URL Is Not Supported: {url}"}), 406
    if err == youtube.ERR_TOO_LONG:
        return (
            jsonify({"error": f"Error: Audio Over 1 Hour Is Not Supported: {url}"}),
            406,
        )
    if err == youtube.ERR_GEOBLOCKED:
        return (
            jsonify(
                {
                    "error": f"Error: This URL has been geoblocked.  Try refreshing to roll a different server region: {url}"
                }
            ),
            406,
        )
    if err == youtube.ERR_PRIVATE:
        return jsonify({"error": f"Error: This URL is private: {url}"}), 406
    if err == youtube.ERR_COPYRIGHT:
        return (
            jsonify(
                {
                    "error": f"Error: This URL has been removed due to a copyright claim: {url}"
                }
            ),
            406,
        )
    if err == youtube.ERR_INVALID_TIMECODE:
        return (
            jsonify({"error": "Error: Your specified timecodes are invalid!"}),
            406,
        )
    if err == youtube.ERR_TRIM_TOO_LONG:
        return (
            jsonify(
                {
                    "error": "Error: Trimmed clips have a maximum duration of 5 minutes."
                }
            ),
            406,
        )
    if err == youtube.ERR_DRM:
        return (
            jsonify(
                {
                    "error": "Error: This track is DRM-protected by SoundCloud, and cannot be downloaded with YTiz. Please try a different track, or a different source."
                }
            ),
            406,
        )
    if err == youtube.ERR_INVALID_OPTION:
        return jsonify({"error": "Error: Invalid request parameters."}), 400
    if err == youtube.ERR_BOT_BLOCKED:
        return (
            jsonify(
                {
                    "error": f"Error: Request was blocked or rate-limited by the source site. Try again later or refresh to roll a different server region: {url}"
                }
            ),
            429,
        )
    if err == youtube.ERR_LIVE:
        return jsonify({"error": "Error: Livestreams are not supported."}), 406

    logger.error("Unhandled error code %s for URL %s", err, url)
    return jsonify({"error": "Error: An unexpected error occurred."}), 500


@app.route("/api/info", methods=["POST"])
def info():
    data, err_resp = _parse_json_body()
    if err_resp:
        return err_resp

    url = data.get("url")
    if not isinstance(url, str) or len(url.strip()) < 1:
        return jsonify({"error": "Error: URL Not Found!"}), 404
    url = url.strip()

    start_time = _parse_timecode(data.get("startTime", 0))
    end_time = _parse_timecode(data.get("endTime", 0))
    if start_time is None or end_time is None:
        return jsonify({"error": "Error: Your specified timecodes are invalid!"}), 400

    audio_format = data.get("format", "mp3")
    if not isinstance(audio_format, str) or audio_format not in youtube.ALLOWED_FORMATS:
        return jsonify({"error": "Error: Invalid audio format."}), 400

    (
        thumbnail,
        title,
        author,
        filename,
        rand_id,
        err,
        resolved_end,
        duration,
    ) = youtube.get_info(url, start_time, end_time, audio_format)
    if err == youtube.ERR_OK:
        return (
            jsonify(
                {
                    "thumbnail": thumbnail,
                    "title": title,
                    "author": author,
                    "filename": filename,
                    "randID": rand_id,
                    "endTime": resolved_end,
                    "duration": duration,
                }
            ),
            200,
        )
    return _error_response(err, url)


@app.route("/api/download", methods=["POST"])
def download():
    data, err_resp = _parse_json_body()
    if err_resp:
        return err_resp

    url = data.get("url")
    if not isinstance(url, str) or len(url.strip()) < 1:
        return jsonify({"error": "Error: URL Not Found!"}), 404
    url = url.strip()

    quality = data.get("quality")
    if (
        isinstance(quality, bool)
        or quality is None
        or str(quality) not in youtube.ALLOWED_QUALITIES
    ):
        logger.warning("Rejected /api/download invalid quality: %r", quality)
        return jsonify({"error": "Error: Invalid audio quality."}), 400

    audio_format = data.get("format")
    if not isinstance(audio_format, str) or audio_format not in youtube.ALLOWED_FORMATS:
        logger.warning("Rejected /api/download invalid format: %r", audio_format)
        return jsonify({"error": "Error: Invalid audio format."}), 400

    rand_id = data.get("randID")
    if not youtube.is_valid_job_id(rand_id):
        logger.warning("Rejected /api/download invalid session ID: %r", rand_id)
        return jsonify({"error": "Error: Invalid download session ID."}), 400

    start_time = _parse_timecode(data.get("startTime", 0))
    end_time = _parse_timecode(data.get("endTime", 0))
    if start_time is None or end_time is None:
        logger.warning(
            "Rejected /api/download invalid timecodes: start=%r end=%r",
            data.get("startTime"),
            data.get("endTime"),
        )
        return jsonify({"error": "Error: Your specified timecodes are invalid!"}), 400

    metadata = bool(data.get("metadata", False))
    trim = bool(data.get("trim", False))
    custom_title = data.get("customTitle") if isinstance(data.get("customTitle"), str) else None
    custom_artist = data.get("customArtist") if isinstance(data.get("customArtist"), str) else None
    custom_filename = data.get("customFilename") if isinstance(data.get("customFilename"), str) else None

    err, actual_filename = youtube.download_video(
        url,
        str(quality),
        metadata,
        rand_id,
        trim,
        start_time,
        end_time,
        audio_format,
        custom_title=custom_title,
        custom_artist=custom_artist,
        custom_filename=custom_filename,
    )
    if err == youtube.ERR_OK:
        return jsonify({"filename": actual_filename, "randID": rand_id}), 200
    return _error_response(err, url)


@app.route("/api/file_send", methods=["POST"])
def file_send():
    data, err_resp = _parse_json_body()
    if err_resp:
        return err_resp

    rand_id = data.get("randID")
    if not youtube.is_valid_job_id(rand_id):
        return jsonify({"error": "Error: Invalid download session ID."}), 400

    file_path, download_name = youtube.resolve_job_output_file(rand_id)
    if not file_path:
        return jsonify({"error": "Error: File not found or already expired."}), 404

    ext = "." + download_name.rsplit(".", 1)[-1].lower() if "." in download_name else ""
    mimetype = AUDIO_MIMETYPES.get(ext, "application/octet-stream")
    file_size = os.path.getsize(file_path)

    def _generate():
        try:
            with open(file_path, "rb") as audio_file:
                while True:
                    chunk = audio_file.read(65536)
                    if not chunk:
                        break
                    yield chunk
        finally:
            try:
                youtube.cleanup_job(rand_id)
            except OSError as error:
                logger.warning("Error cleaning up job %s after send: %s", rand_id, error)

    ascii_name = (
        download_name.encode("ascii", "replace")
        .decode("ascii")
        .replace('"', "_")
        .replace("\\", "_")
        .replace("\r", "")
        .replace("\n", "")
    )
    encoded_name = quote(download_name, safe="")
    headers = {
        "Content-Length": str(file_size),
        "Content-Disposition": (
            f'attachment; filename="{ascii_name}"; filename*=UTF-8\'\'{encoded_name}'
        ),
    }
    return Response(
        stream_with_context(_generate()),
        status=200,
        mimetype=mimetype,
        headers=headers,
    )


@app.route("/api/clear", methods=["POST"])
def clear():
    data, err_resp = _parse_json_body()
    if err_resp:
        return err_resp

    rand_id = data.get("randID")
    if not youtube.is_valid_job_id(rand_id):
        return jsonify({"error": "Error: Invalid download session ID."}), 400

    try:
        youtube.cleanup_job(rand_id)
        return jsonify({"error": ""}), 200
    except OSError as error:
        logger.error("Error deleting directory for job %s: %s", rand_id, error)
        return (
            jsonify({"error": "Error: Failed to Delete Temporary Directory"}),
            500,
        )


@app.route("/api/test", methods=["GET"])
def test():
    return jsonify({"test": "Successful GET Request!"}), 200
