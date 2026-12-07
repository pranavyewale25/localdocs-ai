import tempfile
import unittest
from pathlib import Path

import server


class LocalDocsTests(unittest.TestCase):
    def test_retrieval_ranks_matching_passage(self):
        chunks = [
            {"file": "finance.md", "chunk": 1, "text": "Use OAuth tokens to connect the account."},
            {"file": "safety.md", "chunk": 1, "text": "Evacuation exits lead to the east assembly point."},
        ]
        results = server.retrieve("Where is the evacuation exit?", chunks)
        self.assertEqual(results[0]["file"], "safety.md")

    def test_retrieval_returns_no_unrelated_passage(self):
        chunks = [{"file": "manual.md", "chunk": 1, "text": "The garden hose has a 20 meter reach."}]
        self.assertEqual(server.retrieve("What is the database migration?", chunks), [])

    def test_retrieval_prioritizes_rare_query_terms(self):
        chunks = [
            {"file": "frequent.md", "chunk": 1, "text": "deployment " * 50},
            {"file": "schedule.md", "chunk": 1, "text": "deployment schedule"},
            {"file": "release.md", "chunk": 1, "text": "deployment checklist"},
            {"file": "rotation.md", "chunk": 1, "text": "token rotation checklist for the deployment pipeline"},
        ]
        results = server.retrieve("deployment token", chunks)
        self.assertEqual(results[0]["file"], "rotation.md")

    def test_retrieval_penalizes_long_passages_with_same_matches(self):
        chunks = [
            {"file": "long.md", "chunk": 1, "text": "database migration " + "irrelevant filler " * 100},
            {"file": "short.md", "chunk": 1, "text": "database migration"},
        ]
        results = server.retrieve("database migration", chunks)
        self.assertEqual(results[0]["file"], "short.md")

    def test_split_chunks_respects_maximum(self):
        chunks = server.split_chunks("word " * 2500)
        self.assertGreater(len(chunks), 1)
        self.assertTrue(all(len(chunk) <= server.CHUNK_SIZE for chunk in chunks))

    def test_safe_files_lists_supported_files_only(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "notes.md").write_text("A source note", encoding="utf-8")
            (root / "image.png").write_bytes(b"not text")
            (root / "child").mkdir()
            (root / "child" / "daily.log").write_text("service started", encoding="utf-8")
            files = server.safe_files(root)
            self.assertEqual([item["name"] for item in files], ["child/daily.log", "notes.md"])

    def test_read_document_rejects_paths_outside_root(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory) / "docs"
            root.mkdir()
            outside = Path(directory) / "private.txt"
            outside.write_text("private", encoding="utf-8")
            with self.assertRaises(ValueError):
                server.read_document(root, "../private.txt")


if __name__ == "__main__":
    unittest.main()
