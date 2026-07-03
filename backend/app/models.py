from datetime import datetime, timezone

from flask_login import UserMixin
from werkzeug.security import check_password_hash, generate_password_hash

from app.extensions import db


class User(UserMixin, db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(256), nullable=False)

    user_words = db.relationship("UserWord", back_populates="user", cascade="all, delete-orphan")

    def set_password(self, password: str) -> None:
        self.password_hash = generate_password_hash(password)

    def check_password(self, password: str) -> bool:
        return check_password_hash(self.password_hash, password)


class Word(db.Model):
    __tablename__ = "words"

    id = db.Column(db.Integer, primary_key=True)
    word = db.Column(db.String(120), unique=True, nullable=False, index=True)
    pronunciation = db.Column(db.String(120), nullable=False, default="")
    definition = db.Column(db.Text, nullable=False)
    translation = db.Column(db.Text, nullable=False, default="")
    example_sentences = db.Column(db.JSON, nullable=False, default=list)

    user_words = db.relationship("UserWord", back_populates="word", cascade="all, delete-orphan")


class UserWord(db.Model):
    __tablename__ = "user_words"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    word_id = db.Column(db.Integer, db.ForeignKey("words.id"), nullable=False)
    memorized = db.Column(db.Boolean, nullable=False, default=False)
    liked = db.Column(db.Boolean, nullable=False, default=False)
    memorized_at = db.Column(db.DateTime(timezone=True), nullable=True)

    user = db.relationship("User", back_populates="user_words")
    word = db.relationship("Word", back_populates="user_words")

    __table_args__ = (
        db.UniqueConstraint("user_id", "word_id", name="uq_user_word"),
        db.Index("ix_user_words_user_memorized", "user_id", "memorized"),
        db.Index("ix_user_words_user_memorized_at", "user_id", "memorized_at"),
    )

    def set_memorized(self, value: bool) -> None:
        self.memorized = value
        if value:
            self.memorized_at = datetime.now(timezone.utc)
        else:
            self.memorized_at = None
