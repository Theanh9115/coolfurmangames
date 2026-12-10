"""Verify Paladle's bundled word lists and API against an isolated database."""

import importlib.util
from pathlib import Path
import sqlite3
import sys
import tempfile
import unittest
from contextlib import closing
from unittest.mock import patch


PROJECT_ROOT = Path(__file__).resolve().parents[1]


class PaladleApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.directory = tempfile.TemporaryDirectory()
        cls.database = Path(cls.directory.name) / "test.db"
        connect = sqlite3.connect
        with closing(connect(cls.database)) as conn:
            conn.executescript("""CREATE TABLE scores (username TEXT, game1_score INTEGER);
                INSERT INTO scores VALUES ('Existing player', 42);""")

        spec = importlib.util.spec_from_file_location("paladle_test_app", PROJECT_ROOT / "app/app.py")
        cls.module = importlib.util.module_from_spec(spec)
        sys.modules[spec.name] = cls.module
        # Startup must seed the test database, never the project's leaderboard.
        with patch("sqlite3.connect", side_effect=lambda *args, **kwargs: connect(cls.database)):
            spec.loader.exec_module(cls.module)
        cls.module.DB_PATH = cls.database
        cls.module.app.config["TESTING"] = True
        cls.client = cls.module.app.test_client()

    @classmethod
    def tearDownClass(cls):
        sys.modules.pop("paladle_test_app", None)
        cls.directory.cleanup()

    def test_import_counts_and_existing_scores(self):
        with closing(sqlite3.connect(self.database)) as conn:
            self.assertEqual(conn.execute("SELECT COUNT(*), SUM(is_answer) FROM wordle_words").fetchone(), (12972, 2315))
            self.assertEqual(conn.execute("SELECT * FROM scores").fetchall(), [("Existing player", 42)])

    def test_repeated_import_is_safe(self):
        self.module.initialize_word_database()
        self.test_import_counts_and_existing_scores()

    def test_every_common_answer_is_a_valid_guess(self):
        all_words = set((PROJECT_ROOT / "app/data/official_wordle_all.txt").read_text().upper().split())
        common_words = set((PROJECT_ROOT / "app/data/official_wordle_common.txt").read_text().upper().split())
        self.assertTrue(common_words <= all_words)
        self.assertTrue(all(len(word) == 5 and word.isascii() and word.isalpha() for word in all_words))
        with closing(sqlite3.connect(self.database)) as conn:
            guesses = {row[0] for row in conn.execute("SELECT word FROM wordle_words")}
            answers = {row[0] for row in conn.execute("SELECT word FROM wordle_words WHERE is_answer = 1")}
        self.assertEqual(guesses, all_words)
        self.assertEqual(answers, common_words)

    def test_random_words_come_only_from_common_list(self):
        with closing(sqlite3.connect(self.database)) as conn:
            common = {row[0] for row in conn.execute("SELECT word FROM wordle_words WHERE is_answer = 1")}
        for _ in range(30):
            response = self.client.get("/api/paladle/word")
            self.assertEqual(response.status_code, 200)
            self.assertIn(response.json["word"], common)
            self.assertEqual(response.headers["Cache-Control"], "no-store")

    def test_guess_validation(self):
        for word, expected in [("apple", True), (" APPLE ", True), ("aahed", True), ("zzzzz", False)]:
            response = self.client.post("/api/paladle/check-word", json={"word": word})
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.json, {"valid": expected})

    def test_malformed_guesses(self):
        for payload in [None, [], {}, {"word": 12345}, {"word": "four"}, {"word": "12345"}, {"word": "ééééé"}, {"word": "' OR 1=1 --"}]:
            response = self.client.post("/api/paladle/check-word", json=payload)
            self.assertEqual(response.status_code, 400)
            self.assertEqual(response.json, {"valid": False})


if __name__ == "__main__":
    unittest.main()
