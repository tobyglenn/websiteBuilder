import json
from pathlib import Path
import tempfile
import unittest

from fastapi.testclient import TestClient
from main import create_app


class CatalogTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.path = Path(directory.name) / "catalog.json"
        self.path.write_text(json.dumps({"videos": [
            {"id": "a" * 11, "publishedAt": "2025-11-11", "title": "Earlier"},
            {"id": "b" * 11, "publishedAt": "2026-12-01", "title": "Latest", "transcript": "text"},
        ]}))
        self.client = TestClient(create_app(self.path))
        self.addCleanup(self.client.close)

    def test_paged_public_catalog_and_full_record(self):
        data = self.client.get("/videos?limit=1").json()
        self.assertEqual(data["total"], 2)
        self.assertEqual([v["title"] for v in data["videos"]], ["Latest"])
        self.assertNotIn("transcript", data["videos"][0])
        self.assertEqual(self.client.get("/videos/" + "b" * 11).json()["transcript"], "text")
        self.assertEqual(self.client.get("/videos?offset=1").json()["videos"][0]["title"], "Earlier")
        self.assertEqual(self.client.post("/videos").status_code, 405)

    def test_invalid_input_and_unavailable_source(self):
        for path in ["/videos/abc", "/videos?limit=101", "/videos?offset=-1"]:
            self.assertEqual(self.client.get(path).status_code, 422)
        self.assertEqual(self.client.get("/videos/" + "c" * 11).status_code, 404)
        for bad in ["{", "[]", "{}", '{"videos":[null]}']:
            self.path.write_text(bad)
            self.assertEqual(self.client.get("/videos").status_code, 503)
        self.path.unlink()
        self.assertEqual(self.client.get("/videos").status_code, 503)
