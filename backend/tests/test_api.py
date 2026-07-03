"""API tests using in-memory SQLite."""

import json
import os
import sys
import unittest
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_ROOT))

os.environ["TESTING"] = "1"
os.environ["SECRET_KEY"] = "test-secret"

from app import create_app
from app.extensions import db
from app.models import User, Word


class ApiTests(unittest.TestCase):
    def setUp(self):
        self.app = create_app()
        self.client = self.app.test_client()
        with self.app.app_context():
            db.create_all()
            db.session.add(
                Word(
                    word="abate",
                    pronunciation="/əˈbeɪt/",
                    definition="To reduce in intensity.",
                    translation="减轻",
                    example_sentences=["The storm abated."],
                )
            )
            db.session.commit()

    def tearDown(self):
        with self.app.app_context():
            db.session.remove()
            db.drop_all()

    def register_and_login(self, username="tester", password="secret12"):
        register = self.client.post(
            "/api/auth/register",
            data=json.dumps({"username": username, "password": password}),
            content_type="application/json",
        )
        self.assertEqual(register.status_code, 201)
        return register.get_json()

    def test_register_login_and_stats(self):
        self.register_and_login()

        me = self.client.get("/api/auth/me")
        self.assertEqual(me.status_code, 200)
        self.assertEqual(me.get_json()["user"]["username"], "tester")

        words = self.client.get("/api/words?memorized=false")
        self.assertEqual(words.status_code, 200)
        self.assertEqual(words.get_json()["total"], 1)

        stats = self.client.get("/api/words/stats")
        self.assertEqual(stats.status_code, 200)
        payload = stats.get_json()
        self.assertEqual(payload["left"], 1)
        self.assertEqual(payload["right"], 0)

        by_letter = self.client.get("/api/words?letter=a&memorized=false")
        self.assertEqual(by_letter.get_json()["total"], 1)
        self.assertEqual(by_letter.get_json()["items"][0]["word"], "abate")

    def test_memorize_like_and_search(self):
        self.register_and_login()

        patch = self.client.patch(
            "/api/user-words/1",
            data=json.dumps({"memorized": True, "liked": True}),
            content_type="application/json",
        )
        self.assertEqual(patch.status_code, 200)
        body = patch.get_json()
        self.assertTrue(body["memorized"])
        self.assertTrue(body["liked"])

        memorized = self.client.get("/api/words?memorized=true")
        self.assertEqual(memorized.get_json()["total"], 1)

        search = self.client.get("/api/words?q=减轻")
        self.assertEqual(search.get_json()["total"], 1)

        by_letter = self.client.get("/api/words?letter=a&memorized=true")
        self.assertEqual(by_letter.get_json()["total"], 1)
        self.assertEqual(by_letter.get_json()["items"][0]["word"], "abate")

        no_match = self.client.get("/api/words?letter=z&memorized=true")
        self.assertEqual(no_match.get_json()["total"], 0)

        unmemorize = self.client.patch(
            "/api/user-words/1",
            data=json.dumps({"memorized": False}),
            content_type="application/json",
        )
        self.assertFalse(unmemorize.get_json()["memorized"])


if __name__ == "__main__":
    unittest.main()
