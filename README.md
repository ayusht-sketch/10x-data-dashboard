# Data Dashboard

Upload a CSV, preview the data in a paginated table, and ask questions about it in plain English using an LLM. Built as a small, self-contained Flask + vanilla JS app backed by SQLite.

## Features

- CSV upload with validation (encoding, headers, column-count consistency)
- SQLite-backed storage; each upload becomes its own table
- Paginated data preview (50 rows per page) with sticky header and zebra striping
- Natural-language Q&A over the loaded dataset via the OpenAI SDK pointed at OpenRouter
- Dark/light theme with localStorage persistence
- Professional error handling: offline banner with retry, inline AI-retry, specific CSV error messages

## Tech stack

- **Backend:** Python 3, Flask, SQLite, Gunicorn (production)
- **Frontend:** Vanilla HTML / CSS / JavaScript — no build step
- **LLM:** OpenRouter via the `openai` SDK (default model: `openai/gpt-4o-mini`)

## Project structure

```
dashboard/
├── backend/
│   ├── app.py          # Flask app + routes
│   ├── ai_query.py     # LLM call (OpenRouter)
│   └── database.py     # SQLite helpers
├── frontend/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── data/               # SQLite database lives here (gitignored)
├── Procfile            # Render / Heroku-style process file
├── requirements.txt
└── .env                # Local secrets (gitignored)
```

## Local development

```bash
# 1. Create and activate a virtualenv
python -m venv venv
source venv/bin/activate            # Windows: venv\Scripts\activate

# 2. Install dependencies
pip install -r requirements.txt

# 3. Configure secrets
echo "OPENROUTER_API_KEY=sk-or-..." > .env

# 4. Run the dev server
python backend/app.py
```

Visit http://127.0.0.1:5000.

`PORT` is read from the environment and falls back to `5000`.

## Environment variables

| Variable             | Required | Purpose                                      |
|----------------------|----------|----------------------------------------------|
| `OPENROUTER_API_KEY` | yes      | API key for the `/api/query` endpoint        |
| `PORT`               | no       | Port the dev server binds to (default 5000)  |

## Deployment (Render)

1. Push this repo to GitHub.
2. Create a new **Web Service** on Render, connected to your repo.
3. Set the build command to `pip install -r requirements.txt`.
4. The `Procfile` declares the start command: `web: gunicorn backend.app:app`.
5. Set `OPENROUTER_API_KEY` as an environment variable in the Render dashboard.

> **Note on port binding:** Render injects a `$PORT` environment variable and expects the app to listen on it. If Render's health check fails to reach the service, update the Procfile to bind explicitly:
>
> ```
> web: gunicorn backend.app:app --bind 0.0.0.0:$PORT
> ```

## API

| Method | Route            | Purpose                              |
|--------|------------------|--------------------------------------|
| GET    | `/`              | Serves `index.html`                  |
| GET    | `/health`        | Liveness check                       |
| POST   | `/api/upload`    | Upload a CSV (multipart `file`)      |
| GET    | `/api/data`      | Return rows for a table              |
| GET    | `/api/tables`    | List all tables                      |
| POST   | `/api/query`     | Ask a question about a table         |

## Reporting issues

Email [tools@1to10x.com](mailto:tools@1to10x.com) or use the **Report an issue** link in the footer.
