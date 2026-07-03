import os
from pathlib import Path

from dotenv import load_dotenv
from flask import Flask
from flask_cors import CORS
from flask_login import LoginManager

from app.extensions import db, login_manager, migrate


def create_app() -> Flask:
    env_path = Path(__file__).resolve().parent.parent / ".env"
    load_dotenv(env_path)

    app = Flask(__name__)
    app.config["SECRET_KEY"] = os.getenv("SECRET_KEY", "dev-secret-key")
    app.config["SQLALCHEMY_DATABASE_URI"] = os.getenv(
        "DATABASE_URL", "postgresql://gre:gre@localhost:5432/gre_vocab"
    )
    if os.getenv("TESTING") == "1":
        app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///:memory:"
        app.config["TESTING"] = True
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    app.config["SESSION_COOKIE_HTTPONLY"] = True
    app.config["SESSION_COOKIE_SAMESITE"] = "Lax"

    db.init_app(app)
    migrate.init_app(app, db)
    login_manager.init_app(app)
    login_manager.login_view = None

    cors_origins = os.getenv("CORS_ORIGINS", "http://localhost:5173")
    CORS(
        app,
        origins=[origin.strip() for origin in cors_origins.split(",")],
        supports_credentials=True,
    )

    from app.models import User

    @login_manager.user_loader
    def load_user(user_id: str):
        return db.session.get(User, int(user_id))

    from app.routes.auth import auth_bp
    from app.routes.words import words_bp
    from app.routes.user_words import user_words_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(words_bp)
    app.register_blueprint(user_words_bp)

    @app.get("/api/health")
    def health():
        return {"status": "ok"}

    return app
