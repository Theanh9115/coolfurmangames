from flask import Flask, request, render_template, jsonify
from pathlib import Path
import sqlite3
from datetime import date
from contextlib import closing

app = Flask(__name__)

PROJECT_PATH = Path(__file__).parent
DB_PATH = PROJECT_PATH / "db" / "coolfurmangames.db"

SCORE_COLUMNS = {
    "game1": "game1_score",
    "game2": "game2_score",
    "game3": "game3_score",
    "game4": "game4_score",
}

TIME_FILTERS = ("All time", "This year", "This month", "Today")


def initialize_word_database():
    """Import bundled Wordle guesses and mark common words as possible answers.

    Repeated imports update the word table without changing leaderboard scores.
    """
    data_path = PROJECT_PATH / "data"
    all_words = set((data_path / "official_wordle_all.txt").read_text().upper().split())
    common_words = set((data_path / "official_wordle_common.txt").read_text().upper().split())
    with closing(sqlite3.connect(DB_PATH)) as conn:
        with conn:
            conn.execute("""CREATE TABLE IF NOT EXISTS wordle_words (
                word TEXT PRIMARY KEY,
                is_answer INTEGER NOT NULL DEFAULT 0
            )""")
            conn.executemany(
                """INSERT INTO wordle_words (word, is_answer) VALUES (?, ?)
                   ON CONFLICT(word) DO UPDATE SET is_answer = excluded.is_answer""",
                [(word, int(word in common_words)) for word in sorted(all_words)],
            )


@app.route("/api/paladle/word")
def random_paladle_word():
    """Return a randomly selected common Wordle answer without browser caching."""
    with closing(sqlite3.connect(DB_PATH)) as conn:
        row = conn.execute(
            "SELECT word FROM wordle_words WHERE is_answer = 1 ORDER BY RANDOM() LIMIT 1"
        ).fetchone()
    if row is None:
        return jsonify(error="No answer words are available."), 503
    # Return the word
    response = jsonify(word=row[0])
    response.headers["Cache-Control"] = "no-store"
    return response


@app.route("/api/paladle/check-word", methods=["POST"])
def check_paladle_word():
    """Check a five-letter guess against the full Wordle list, ignoring case."""
    data = request.get_json(silent=True)
    word = data.get("word") if isinstance(data, dict) else None
    if not isinstance(word, str):
        return jsonify(valid=False), 400
    word = word.strip().upper()
    # Check valid world
    if len(word) != 5 or not word.isascii() or not word.isalpha():
        return jsonify(valid=False), 400
    with closing(sqlite3.connect(DB_PATH)) as conn:
        row = conn.execute("SELECT 1 FROM wordle_words WHERE word = ?", (word,)).fetchone()
    # Return true is row is not none
    return jsonify(valid=row is not None)


def connect_scores():
    """Open the scores database and add any missing game score columns.

    Existing records are preserved, and new score columns default to zero.
    The caller is responsible for closing the returned SQLite connection.
    """
    conn = sqlite3.connect(DB_PATH)
    # Upgrade existing databases without replacing their saved scores.
    columns = {row[1] for row in conn.execute("PRAGMA table_info(scores)")}
    for column in SCORE_COLUMNS.values():
        if column not in columns:
            conn.execute(f"ALTER TABLE scores ADD COLUMN {column} INTEGER DEFAULT 0")
    conn.commit()
    return conn


@app.route("/template")
def home():
    """Return the rendered base template page."""
    return render_template("template.html")


@app.route("/leaderboard.html")
def leaderboard():
    """Render the leaderboard for the requested game and time filter.

    Unsupported query parameter values default to game1 and All time.
    """
    selected_game = request.args.get("game", "game1")
    if selected_game not in SCORE_COLUMNS:
        selected_game = "game1"

    selected_filter = request.args.get("filter", "All time")
    if selected_filter not in TIME_FILTERS:
        selected_filter = "All time"

    users = load_users(selected_game, selected_filter)

    return render_template(
        "leaderboard.html",
        users=users,
        score_field=SCORE_COLUMNS[selected_game],
        selected_game=selected_game,
        selected_filter=selected_filter,
        time_filters=TIME_FILTERS,
    )


def load_users(selected_game, selected_filter):
    """Return score records ranked by the selected game's score, highest first.

    Args:
        selected_game: A validated game identifier from SCORE_COLUMNS.
        selected_filter: A validated time filter from TIME_FILTERS.

    Returns:
        A list of record dictionaries with missing scores represented as zero.
    """
    filters_query = {
        "Today": "date = date('now', 'localtime')",
        "This month": "strftime('%Y-%m', date) = strftime('%Y-%m', 'now', 'localtime')",
        "This year": "strftime('%Y', date) = strftime('%Y', 'now', 'localtime')",
        "All time": "1=1"
    }

    query = f"""
        SELECT
            username,
            COALESCE(game1_score, 0) AS game1_score,
            COALESCE(game2_score, 0) AS game2_score,
            COALESCE(game3_score, 0) AS game3_score,
            COALESCE(game4_score, 0) AS game4_score,
            date
        FROM scores
        WHERE {filters_query[selected_filter]}
        ORDER BY {SCORE_COLUMNS[selected_game]} DESC
    """

    conn = connect_scores()
    conn.row_factory = sqlite3.Row

    users = conn.execute(query).fetchall()
    conn.close()
    return [dict(user) for user in users]
        
@app.route("/<game_name>")
def get_game(game_name):
    games = ["paladin-jump.txt", "tic-tac-toe.txt", "flappy-furman.txt", "paladle.txt"]
    content = []
    for g in games:
        with open(g, "r") as f:
            content.append(f.read())
            
    games = {
        "paladin-jump": content[0],
        "tic-tac-toe": content[1],
        "flappy-furman": content[2],
        "paladle": content[3]
    }
    
    scripts = {
        "paladin-jump": "/static/js/paladin-jump.js",
        "tic-tac-toe": "/static/js/game2.js",
        "flappy-furman": "/static/js/game3.js",
        "paladle": "/static/js/game4.js"
    }

    return render_template("games.html", game_name=game_name, games=games, scripts=scripts)
    
@app.route("/submit-scores", methods=["POST"])
def submit_scores():
    """Save a named submission containing all four game scores and today's date.

    Reads username and game score fields from the request's JSON object.
    Missing scores default to zero; duplicate names create separate records.

    Returns:
        A JSON success message, or a JSON error with HTTP 400 for a blank name.
    """
    req = request.get_json()
    username = req.get("username", "").strip()
    if not username:
        return jsonify(error="Please enter a name."), 400

    scores = [req.get(column, 0) for column in SCORE_COLUMNS.values()]
    conn = connect_scores()
    try:
        with conn:
            conn.execute(
                """INSERT INTO scores
                   (username, game1_score, game2_score, game3_score, game4_score, date)
                   VALUES (?, ?, ?, ?, ?, ?)""",
                (username, *scores, date.today().isoformat()),
            )
    finally:
        conn.close()

    return jsonify(message="All scores submitted to the leaderboard.")


initialize_word_database()
