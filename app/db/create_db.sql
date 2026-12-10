CREATE TABLE IF NOT EXISTS scores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL,
    game1_score INTEGER,
    game2_score INTEGER,
    game3_score INTEGER,
    game4_score INTEGER DEFAULT 0,
    date TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS wordle_words (
    word TEXT PRIMARY KEY,
    is_answer INTEGER NOT NULL DEFAULT 0
);
