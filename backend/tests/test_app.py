"""Backend integration tests that run without PostgreSQL when unavailable."""

import os
import sys
import unittest
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_ROOT))

os.environ.setdefault("DATABASE_URL", "postgresql://gre:gre@localhost:5432/gre_vocab")
os.environ.setdefault("SECRET_KEY", "test-secret")

from app import create_app


class AppFactoryTests(unittest.TestCase):
    def test_create_app(self):
        app = create_app()
        self.assertIsNotNone(app)
        self.assertEqual(app.config["SECRET_KEY"], "test-secret")

    def test_health_route_registered(self):
        app = create_app()
        client = app.test_client()
        response = client.get("/api/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json(), {"status": "ok"})


if __name__ == "__main__":
    unittest.main()
