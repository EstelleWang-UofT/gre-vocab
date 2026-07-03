from flask import Blueprint, jsonify, request
from flask_login import current_user, login_required
from sqlalchemy import and_, func, or_

from app.extensions import db
from app.models import UserWord, Word

words_bp = Blueprint("words", __name__, url_prefix="/api/words")


def _word_to_dict(word: Word, user_word: UserWord | None) -> dict:
    return {
        "id": word.id,
        "word": word.word,
        "pronunciation": word.pronunciation,
        "definition": word.definition,
        "translation": word.translation,
        "example_sentences": word.example_sentences or [],
        "memorized": bool(user_word.memorized) if user_word else False,
        "liked": bool(user_word.liked) if user_word else False,
        "memorized_at": user_word.memorized_at.isoformat() if user_word and user_word.memorized_at else None,
    }


def _apply_search(query, q: str):
    pattern = f"%{q}%"
    return query.filter(
        or_(
            Word.word.ilike(pattern),
            Word.definition.ilike(pattern),
            Word.translation.ilike(pattern),
        )
    )


@words_bp.get("")
@login_required
def list_words():
    memorized_param = request.args.get("memorized")
    q = (request.args.get("q") or "").strip()
    page = max(int(request.args.get("page", 1)), 1)
    limit = min(max(int(request.args.get("limit", 50)), 1), 200)

    uw = db.aliased(UserWord)
    base = (
        db.session.query(Word, uw)
        .outerjoin(
            uw,
            and_(uw.word_id == Word.id, uw.user_id == current_user.id),
        )
    )

    if q:
        base = _apply_search(base, q)

    letter = (request.args.get("letter") or "").strip()
    if len(letter) == 1 and letter.isalpha():
        base = base.filter(Word.word.ilike(f"{letter.lower()}%"))

    if memorized_param == "true":
        base = base.filter(uw.memorized.is_(True))
        base = base.order_by(uw.memorized_at.desc().nullslast(), Word.word.asc())
    elif memorized_param == "false":
        base = base.filter(or_(uw.id.is_(None), uw.memorized.is_(False)))
        base = base.order_by(Word.word.asc())
    else:
        base = base.order_by(Word.word.asc())

    total = base.count()
    rows = base.offset((page - 1) * limit).limit(limit).all()

    return jsonify(
        {
            "items": [_word_to_dict(word, user_word) for word, user_word in rows],
            "page": page,
            "limit": limit,
            "total": total,
            "pages": (total + limit - 1) // limit if total else 0,
        }
    )


@words_bp.get("/stats")
@login_required
def word_stats():
    total_words = db.session.query(func.count(Word.id)).scalar() or 0
    memorized_count = (
        db.session.query(func.count(UserWord.id))
        .filter(UserWord.user_id == current_user.id, UserWord.memorized.is_(True))
        .scalar()
        or 0
    )
    left = max(total_words - memorized_count, 0)
    right = memorized_count
    total = left + right
    left_pct = left / total if total else 0
    right_pct = right / total if total else 0

    return jsonify(
        {
            "left": left,
            "right": right,
            "leftPct": left_pct,
            "rightPct": right_pct,
        }
    )
