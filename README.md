# Guruji Sangat Portland

A website for the Portland, Oregon Sangat: satsangs and in-person gatherings, prayer
requests, shabads, devotees' experiences, seva and donations.

| Folder      | What it is                                                              |
| ----------- | ----------------------------------------------------------------------- |
| `frontend/` | The website: Next.js, React, Tailwind CSS and shadcn/ui                 |
| `backend/`  | The API: Python, FastAPI, SQLAlchemy, with Alembic database migrations  |
| `infra/`    | AWS, described in Terraform: Fargate, RDS Postgres, CloudFront, SES     |
| `scripts/`  | `deploy.sh` builds and releases a new version                           |
| `docs/`     | [Deploying to AWS](docs/deployment.md)                                  |

Inside `backend/app`: `models.py` is the database, `schemas.py` is what the API accepts and
returns, `routers/` holds the features, `core/` holds settings, security and email, and
`cli.py` has maintenance commands.

## Run it locally

### What you need

- [Docker Desktop](https://www.docker.com/products/docker-desktop/), open and running
- [uv](https://docs.astral.sh/uv/), which also installs Python if needed
- [Node.js](https://nodejs.org/) 24 or newer

### First-time setup

Run these from the project folder (`guruseva/`):

```bash
# 1. Start Postgres and the local mailbox
docker compose up -d --wait

# 2. Set up the backend
cd backend
cp -n .env.example .env              # keeps your .env if you already have one
uv sync
uv run alembic upgrade head          # create the tables
uv run python -m app.cli seed --meeting-url "YOUR ZOOM LINK"
uv run python -m app.cli make-admin you@example.com --name "Your Name"

# 3. Set up the website
cd ../frontend
npm install
```

`make-admin` asks you to choose a password. `seed` adds the readings, a dozen sample songs and
the next 8 Monday satsangs. Running it again only adds what is missing; it does not change existing
satsangs, and it leaves the songs alone once there are any.

The songs play on Sangat Radio, which is muted until a visitor turns it on. The radio plays every
YouTube song in the library in a random order. Admins choose the songs on the Shabads page.

### Start it each time

Open Docker Desktop, then use two terminals, both starting in the project folder.

Terminal 1, the backend:

```bash
docker compose up -d --wait
cd backend
uv run alembic upgrade head          # applies any new database changes
uv run uvicorn app.main:app --reload
```

Terminal 2, the website:

```bash
cd frontend
npm run dev
```

| Open | Address |
| --- | --- |
| Website | http://localhost:3000 |
| Emails sent by the site (none leave your computer) | http://localhost:8025 |
| API reference | http://localhost:8000/api/docs |

### Stop it

Press `Ctrl+C` in both terminals, then run `docker compose stop` in the project folder. Your
data is kept for next time.

### Google sign-in and donations

Both stay switched off until their keys are in `backend/.env`. `backend/.env.example` says
where to get each one. Restart the backend after changing `.env`.

### If something goes wrong

| Problem | What to do |
| --- | --- |
| `Cannot connect to the Docker daemon` | Open Docker Desktop and wait until it says it is running. |
| Port 3000 or 8000 is already in use | The site may already be running. Find it with `lsof -i :3000` or `lsof -i :8000`, then stop it with `kill PID`. |
| Port 5432 is already in use | Another Postgres is running. If it came from Homebrew, `brew services list` shows its name; stop it with `brew services stop NAME`. |
| Pages open but nothing loads | The backend is not running. Check terminal 1 and http://localhost:8000/api/health. |
| The confirmation email never arrives | Local emails go to http://localhost:8025, not your real inbox. |
| You want to start again from nothing | `docker compose down -v` **deletes all local data**. Then repeat the first-time setup. |

## Who can see what

| | Visitor | Approved member | Admin |
| --- | --- | --- | --- |
| Teachings, shabads, gathering dates | yes | yes | yes |
| Addresses, Zoom links, host and volunteer names | no | yes | yes |
| Prayer requests | no | after review | yes |
| Experiences | those marked public, after review | after review | yes |
| Name on an anonymous prayer | no | no | while reviewing |
| Member contact details, donations | no | no | yes |

These rules are enforced by the API, not only hidden on the page.

## Tests

```bash
docker compose exec db createdb -U guruseva guruseva_test   # first time only
cd backend && uv run pytest && uv run ruff check .
cd frontend && npm test && npm run typecheck && npm run lint
```

After changing `models.py`, create a migration and read it before applying it:

```bash
uv run alembic revision --autogenerate -m "describe the change"
uv run alembic upgrade head
```
