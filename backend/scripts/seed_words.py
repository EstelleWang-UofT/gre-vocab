import json
import sys
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_ROOT))

from app import create_app
from app.extensions import db
from app.models import Word

DATA_PATH = Path(__file__).resolve().parent.parent.parent / "data" / "gre_words.json"


def seed_words() -> None:
    if not DATA_PATH.exists():
        print(f"Word data not found at {DATA_PATH}")
        print("Run: python scripts/generate_word_data.py")
        sys.exit(1)

    with DATA_PATH.open(encoding="utf-8") as f:
        words_data = json.load(f)

    app = create_app()
    with app.app_context():
        inserted = 0
        updated = 0
        for entry in words_data:
            existing = Word.query.filter_by(word=entry["word"]).first()
            if existing:
                existing.pronunciation = entry.get("pronunciation", "")
                existing.definition = entry["definition"]
                existing.translation = entry.get("translation", "")
                existing.example_sentences = entry.get("example_sentences", [])
                updated += 1
            else:
                db.session.add(
                    Word(
                        word=entry["word"],
                        pronunciation=entry.get("pronunciation", ""),
                        definition=entry["definition"],
                        translation=entry.get("translation", ""),
                        example_sentences=entry.get("example_sentences", []),
                    )
                )
                inserted += 1
        db.session.commit()
        total = Word.query.count()
        print(f"Seed complete: {inserted} inserted, {updated} updated, {total} total words.")


if __name__ == "__main__":
    seed_words()
