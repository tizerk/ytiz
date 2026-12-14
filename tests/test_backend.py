import os
import sys

import pytest

BACKEND_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), os.pardir, "flask-backend")
)
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

import youtube  # noqa: E402
from app import app as flask_app  # noqa: E402


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(youtube, "TEMP_ROOT", os.path.realpath(str(tmp_path)))
    flask_app.config["TESTING"] = True
    with flask_app.test_client() as test_client:
        yield test_client


def test_health(client):
    resp = client.get("/api/test")
    assert resp.status_code == 200


def test_info_and_download_validation(client):
    resp = client.post(
        "/api/info", json={"url": "", "startTime": 0, "endTime": 0, "format": "mp3"}
    )
    assert resp.status_code == 404

    resp = client.post(
        "/api/info",
        json={
            "url": "https://soundcloud.com/a/b",
            "startTime": 0,
            "endTime": 0,
            "format": "wav",
        },
    )
    assert resp.status_code == 400

    resp = client.post(
        "/api/download",
        json={
            "url": "https://soundcloud.com/a/b",
            "quality": "128",
            "metadata": True,
            "randID": "../etc",
            "trim": False,
            "startTime": 0,
            "endTime": 0,
            "format": "mp3",
        },
    )
    assert resp.status_code == 400


def test_file_send_and_clear_guards(client):
    assert client.post("/api/file_send", json={"filepath": "/etc/passwd"}).status_code == 400
    assert client.post("/api/clear", json={"randID": "1/../.."}).status_code == 400
    assert client.post("/api/clear", json={"randID": "a" * 32}).status_code == 200

    job_id = "b" * 32
    job_dir = youtube.get_job_dir(job_id)
    os.makedirs(job_dir)
    with open(os.path.join(job_dir, "Track.mp3"), "wb") as f:
        f.write(b"data")

    resp = client.post("/api/file_send", json={"randID": job_id})
    assert resp.status_code == 200
    assert resp.data == b"data"
    resp.close()
    assert not os.path.exists(job_dir)
