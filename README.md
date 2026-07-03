# GRE Vocabulary Memorization Website

A two-column GRE vocabulary study app with Flask, PostgreSQL, and React.

## Features

- Register/login with session-based auth
- ~3000 GRE words with Chinese translations
- Two-column memorize workflow (Learning / Memorized)
- Column counts and percentages
- Search by English word, definition, or Chinese translation
- Like words for quick highlighting
- Virtual scrolling for large word lists

## Prerequisites

- Python 3.11+
- Node.js 20+ (for the React frontend)
- Docker Desktop (for PostgreSQL)

## Quick Start

### 1. Start PostgreSQL

```bash
docker compose up -d
```

### 2. Backend setup

```bash
cd backend
python -m venv .venv

# Windows
.\.venv\Scripts\activate

pip install -r requirements.txt
copy .env.example .env

# Generate word data from GRE3000 source (already included in data/)
python scripts/generate_word_data.py

# Initialize database
set FLASK_APP=run.py
flask db init
flask db migrate -m "initial"
flask db upgrade
python scripts/seed_words.py

flask run
```

Backend runs at `http://localhost:5000`.

### 3. Frontend setup

```bash
cd frontend

# Windows: if npm fails with UNABLE_TO_VERIFY_LEAF_SIGNATURE, run this first:
# $env:NODE_OPTIONS="--use-system-ca"

npm install
npm run dev
```

Frontend runs at `http://localhost:5173` and proxies `/api` to Flask.

## Project Structure

```
gre-vocab/
├── backend/          # Flask API
├── frontend/         # React + Vite SPA
├── data/             # GRE word source + generated JSON
└── docker-compose.yml
```

## API Overview

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/auth/me` | Current user |
| GET | `/api/words` | List/search words |
| GET | `/api/words/stats` | Column counts and percentages |
| PATCH | `/api/user-words/:word_id` | Update memorized/liked |

## Word Data

Source: `data/gre3000_source.json` (GRE3000 list with Chinese translations).

Run `python scripts/generate_word_data.py` to regenerate `data/gre_words.json`, then `python scripts/seed_words.py` to load into PostgreSQL.

Optional: install NLTK WordNet for richer English definitions:

```bash
pip install nltk
python -c "import nltk; nltk.download('wordnet'); nltk.download('omw-1.4')"
```

## Development Notes

- User-word rows are created lazily on first memorize/like action.
- Memorized words sort by `memorized_at` descending (newest at top).

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.
