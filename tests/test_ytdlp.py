import os
import sys

import yt_dlp

BACKEND_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), os.pardir, "flask-backend")
)
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

import youtube  # noqa: E402


def _loaded_extractors():
    with yt_dlp.YoutubeDL(
        {"allowed_extractors": list(youtube.ALLOWED_EXTRACTORS), "quiet": True}
    ) as ydl:
        return list(ydl._ies.values())


def test_extractor_allowlist():
    extractors = _loaded_extractors()
    names = {ie.IE_NAME.lower() for ie in extractors}
    assert "youtube" not in names
    assert "generic" not in names

    supported = [
        "https://www.tiktok.com/t/ZPFYysJQV/",
        "https://vm.tiktok.com/ZM123456/",
        "https://www.tiktok.com/@user/video/1234567890",
        "https://t.co/abcde",
        "https://x.com/user/status/123456",
        "https://artist.bandcamp.com/track/stick-it",
        "https://soundcloud.com/user/track",
    ]
    for url in supported:
        assert any(ie.suitable(url) for ie in extractors), f"No extractor for {url}"

    for url in [
        "https://www.youtube.com/watch?v=jNQXAC9IVRw",
        "https://example.com/audio.mp3",
    ]:
        assert not any(ie.suitable(url) for ie in extractors), f"Should block {url}"


def test_validate_timecodes():
    assert youtube.validate_timecodes(0, 0, 600) == (youtube.ERR_OK, 0)
    assert youtube.validate_timecodes(60, 0, 600)[0] == youtube.ERR_TRIM_TOO_LONG
    assert youtube.validate_timecodes(0, 0, 3601)[0] == youtube.ERR_TOO_LONG
    assert youtube.validate_timecodes(0, 0, None) == (youtube.ERR_OK, 0)
    assert youtube.validate_timecodes(50, 20, 120)[0] == youtube.ERR_INVALID_TIMECODE
