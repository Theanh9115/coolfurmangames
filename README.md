# Cool Furman Games

## Initialize the score database

From the repository root, run this once before starting the app:

```sh
sqlite3 app/db/coolfurmangames.db ".read app/db/create_db.sql"
```

This creates the leaderboard and Wordle word tables in the SQLite database used
by Flask. Existing scores are preserved.

## Paladle word API

Flask imports the bundled lists in `app/data` into `wordle_words` at startup.
No external word service is needed while playing.

- `GET /api/paladle/word` returns `{ "word": "APPLE" }`, randomly selected from the common answer list. Responses are not cached.
- `POST /api/paladle/check-word` accepts `{ "word": "APPLE" }` and returns `{ "valid": true }` or `{ "valid": false }` using the full guess list. Matching ignores case. Malformed guesses return HTTP 400.

Word lists are sourced from [deedy/wordle-solver](https://github.com/deedy/wordle-solver):
[all valid guesses](https://github.com/deedy/wordle-solver/blob/main/data/official_wordle_all.txt)
and [common answers](https://github.com/deedy/wordle-solver/blob/main/data/official_wordle_common.txt).

After installing `app/requirements.txt`, run the API checks with
`python -m unittest discover -s tests`. They use a temporary database.
