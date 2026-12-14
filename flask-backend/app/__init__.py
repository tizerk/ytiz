import logging
import os

from dotenv import load_dotenv
from flask import Flask
from flask_cors import CORS

import youtube

load_dotenv()

if not logging.getLogger().handlers:
    logging.basicConfig(level=logging.INFO)

app = Flask(__name__)
app.config["SECRET_KEY"] = os.getenv("secret_key")

raw_origins = os.getenv("origin", "")
allowed_origins = [
    origin.strip().rstrip("/") for origin in raw_origins.split(",") if origin.strip()
]
CORS(app, resources={r"/api/*": {"origins": allowed_origins}})

with app.app_context():
    youtube.cleanup_stale_jobs()

from app import routes
