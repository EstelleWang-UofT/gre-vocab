from flask import Blueprint, jsonify, request
from flask_login import current_user, login_required

from app.extensions import db
from app.models import UserWord, Word

user_words_bp = Blueprint("user_words", __name__, url_prefix="/api/user-words")


def _word_response(word: Word, user_word: UserWord) -> dict:
    return {
        "id": word.id,
        "word": word.word,
        "pronunciation": word.pronunciation,
        "definition": word.definition,
        "translation": word.translation,
        "example_sentences": word.example_sentences or [],
        "memorized": user_word.memorized,
        "liked": user_word.liked,
        "memorized_at": user_word.memorized_at.isoformat() if user_word.memorized_at else None,
    }


@user_words_bp.patch("/<int:word_id>")
@login_required
def update_user_word(word_id: int):
    word = db.session.get(Word, word_id)
    if not word:
        return jsonify({"error": "Word not found."}), 404

    data = request.get_json(silent=True) or {}
    if "memorized" not in data and "liked" not in data:
        return jsonify({"error": "No valid fields to update."}), 400

    user_word = UserWord.query.filter_by(user_id=current_user.id, word_id=word_id).first()
    if not user_word:
        user_word = UserWord(user_id=current_user.id, word_id=word_id)
        db.session.add(user_word)

    if "memorized" in data:
        user_word.set_memorized(bool(data["memorized"]))
    if "liked" in data:
        user_word.liked = bool(data["liked"])

    db.session.commit()
    return jsonify(_word_response(word, user_word))
