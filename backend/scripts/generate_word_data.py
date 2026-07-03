"""Convert GRE3000 source JSON into gre_words.json for seeding."""

import json
from pathlib import Path

try:
    from nltk.corpus import wordnet
except ImportError:
    wordnet = None

ROOT = Path(__file__).resolve().parent.parent.parent
SOURCE_PATH = ROOT / "data" / "gre3000_source.json"
OUTPUT_PATH = ROOT / "data" / "gre_words.json"


def english_definition(word: str) -> str:
    if wordnet:
        synsets = wordnet.synsets(word)
        if synsets:
            return synsets[0].definition().capitalize()
    return ""


def example_for(word: str) -> list[str]:
    return [
        f"Students preparing for the GRE should know the word '{word}'.",
        f"The professor used '{word}' to describe the concept in lecture.",
    ]


def pronunciation(usphone: str, ukphone: str) -> str:
    phone = usphone or ukphone or ""
    if not phone:
        return ""
    return f"/{phone}/"


def convert() -> None:
    if not SOURCE_PATH.exists():
        raise FileNotFoundError(
            f"Missing {SOURCE_PATH}. Download GRE3000_3_T.json into data/gre3000_source.json"
        )

    with SOURCE_PATH.open(encoding="utf-8") as f:
        source = json.load(f)

    words = []
    seen = set()
    for entry in source:
        word = (entry.get("name") or "").strip().lower()
        if not word or word in seen:
            continue
        seen.add(word)

        translations = entry.get("trans") or []
        translation = "；".join(t.strip() for t in translations if t.strip())

        words.append(
            {
                "word": word,
                "pronunciation": pronunciation(
                    entry.get("usphone", ""), entry.get("ukphone", "")
                ),
                "definition": english_definition(word),
                "translation": translation,
                "example_sentences": example_for(word),
            }
        )

    words.sort(key=lambda item: item["word"])
    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with OUTPUT_PATH.open("w", encoding="utf-8") as f:
        json.dump(words, f, ensure_ascii=False, indent=2)

    print(f"Wrote {len(words)} words to {OUTPUT_PATH}")


if __name__ == "__main__":
    convert()
