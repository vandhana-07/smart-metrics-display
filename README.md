# Smart Metrics Display

Smart Metrics Display is a small full-stack dashboard for viewing business metrics. The React interface signs in authorized users with an email one-time password (OTP), then loads metric rows from a FastAPI service backed by MySQL.

## Preview

![Smart Metrics Display login screen](docs/screenshots/login.jpg)

The local development login screen. Business metrics are available after email OTP authentication.

![Smart Metrics Display dashboard](docs/screenshots/dashboard.png)

Dashboard screenshot supplied from a local run; displayed values can differ from the sample schema.

## Features

- Email OTP login for addresses explicitly listed in the database.
- Resend OTP control with a 60-second countdown matching the backend cooldown.
- A dashboard for Revenue, Customers, Orders, Profit, Growth, and additional metric rows.
- Metric creation timestamps and `Y`/`N` active status in MySQL; inactive rows are omitted from the dashboard API.
- MySQL schema and sample metrics for local setup.
- Rate-limited API endpoints and one-hour bearer tokens.
- FastAPI's interactive API reference at `/docs`.

## Architecture

```mermaid
flowchart LR
  Browser[React dashboard] -->|JSON and bearer token| API[FastAPI]
  API -->|read and update| DB[(MySQL)]
  API -->|send login OTP| SMTP[SMTP mail server]
```

The browser requests an OTP, submits the code for verification, and keeps the returned access token in `sessionStorage`. The API checks that the email belongs to an active authorized user before issuing a token and checks authorization again when the dashboard requests metrics.

## Project layout

```text
backend/
  .env.example       Example local configuration (copy to .env)
  main.py            FastAPI application and HTTP endpoints
  database.py        MySQL connection setup
  email_service.py   SMTP delivery for OTPs
  otp_service.py     OTP generation and keyed hashing
  rate_limiter.py    IP-based rate limiting
  requirements.txt   Pinned Python dependencies
  schema.sql         Database and sample metric initialization
  migrate_metrics_metadata.sql  One-time update for existing metrics tables
frontend/
  src/               React app, login, dashboard, and API client
  package.json       Frontend scripts and dependencies
```

## Requirements

- Python and pip, using a Python version supported by the pinned packages.
- Node.js and npm, using a version supported by the locked Vite release.
- MySQL and an SMTP account that can send email from your development environment.

## Local setup

Run commands from the project root unless a command first changes directories.

### 1. Create the MySQL database and tables

The schema creates the `smart_metrics` database and three tables. It also inserts sample metric rows with `INSERT IGNORE`, so rerunning it does not replace existing values.

```bash
mysql -u root -p < backend/schema.sql
```

Register at least one allowed email address. For example, open a MySQL session with `mysql -u root -p smart_metrics` and run:

```sql
INSERT INTO authorized_users (email, full_name)
VALUES ('you@example.com', 'Your Name');
```

The API's database account needs to read `metrics` and `authorized_users`, and read and write `email_otps`. The example above uses the local MySQL root account only to initialize the database and register a user.

### 2. Configure the backend

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env` with the MySQL and SMTP settings described below. Set `OTP_SECRET` and `JWT_SECRET` to separate, random values; for example, generate each with `openssl rand -hex 32`. Keep `backend/.env` private and out of version control.

Install the Python packages and start the API:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
uvicorn main:app --reload
```

On Windows, activate the environment with `.venv\Scripts\activate`. The API listens at `http://127.0.0.1:8000` by default. Its interactive reference is at `http://127.0.0.1:8000/docs`.

### 3. Start the frontend

In a second terminal, from the project root:

```bash
cd frontend
npm ci
npm run dev
```

Open the local Vite URL printed in the terminal (normally `http://localhost:5173`). Enter an email present in `authorized_users`, request an OTP, and enter the code delivered by the configured SMTP server.

## Configuration

The backend reads these variables from `backend/.env`:

| Variable | Purpose |
| --- | --- |
| `DB_HOST` | MySQL server host. |
| `DB_PORT` | MySQL port; defaults to `3306` in the connection helper. |
| `DB_USER` | MySQL application username. |
| `DB_PASSWORD` | MySQL application password. |
| `DB_NAME` | Database name, normally `smart_metrics`. |
| `SMTP_HOST` | SMTP server host. |
| `SMTP_PORT` | SMTP server port used with STARTTLS. |
| `SMTP_EMAIL` | Sender account address. |
| `SMTP_PASSWORD` | SMTP credential or provider-specific app password. |
| `OTP_SECRET` | Secret key used to HMAC OTP values before storage. |
| `JWT_SECRET` | Secret key used to sign HS256 access tokens. |

The frontend currently points to `http://127.0.0.1:8000` in `frontend/src/api.js`, and the backend currently allows the Vite origin `http://localhost:5173` in `backend/main.py`. For another host or a deployed environment, update both settings to the intended API URL and frontend origin, and use HTTPS.

## Database schema

`backend/schema.sql` creates:

- `metrics`: unique metric name, decimal value, optional unit, creation timestamp, and `Y`/`N` active status.
- `authorized_users`: unique email, display name, active flag, and creation timestamp. Users are added manually; there is no user-administration screen.
- `email_otps`: one current OTP hash per email, its expiry, failed-attempt count, and creation time. Successful verification deletes the row.

The sample rows are illustrative INR and count values. Replace them with your own metrics before using the dashboard for real reporting. Add or update metric rows directly in MySQL; the application does not currently provide a metrics editor. Each metric has a `created_at` timestamp and an `is_active` value of `Y` or `N`. The dashboard API returns only active (`Y`) rows.

For an existing database, run this one-time migration from the project root:

```bash
mysql -u root -p < backend/migrate_metrics_metadata.sql
```

Existing metrics receive the time the migration runs as `created_at`; their original creation time was not stored. To hide a metric, mark it inactive in MySQL:

```sql
UPDATE smart_metrics.metrics SET is_active = 'N' WHERE metric_name = 'Orders';
```

To show it again, set `is_active` to `'Y'`.

## API usage

All request and response bodies are JSON. Open `http://127.0.0.1:8000/docs` for the generated OpenAPI interface.

| Method and path | Authentication | Description |
| --- | --- | --- |
| `GET /` | None | Returns an API-running message. |
| `POST /send-otp` | None | Accepts `{"email":"you@example.com"}` and emails a code to an active authorized address. |
| `POST /verify-otp` | None | Accepts `{"email":"you@example.com","otp":"123456"}` and returns a bearer access token on success. |
| `GET /metrics` | `Authorization: Bearer <access_token>` | Returns active metric records with `id`, `metric_name`, `metric_value`, `unit`, `created_at`, and `is_active`. |

Example login requests:

```bash
curl -X POST http://127.0.0.1:8000/send-otp \
  -H 'Content-Type: application/json' \
  -d '{"email":"you@example.com"}'

curl -X POST http://127.0.0.1:8000/verify-otp \
  -H 'Content-Type: application/json' \
  -d '{"email":"you@example.com","otp":"123456"}'
```

The limiter uses the client IP and has a configured default of 100 requests per minute. `/send-otp` has an explicit limit of 5 requests per minute and also enforces a 60-second wait between requests for the same email. `/verify-otp` has an explicit limit of 10 requests per minute and allows up to five incorrect attempts for an OTP. `/metrics` has an explicit limit of 60 requests per minute. Input validation errors use FastAPI's standard `422` response; unauthorized emails receive `403`; expired or incorrect codes receive `400`; invalid or expired tokens receive `401`; and rate-limit or attempt-limit responses use `429`.

## Security and limitations

- Only active addresses in `authorized_users` can request an OTP or access metrics.
- OTPs are six digits, expire after five minutes, and are stored as HMAC-SHA256 hashes using `OTP_SECRET`. `JWT_SECRET` signs bearer tokens that expire after one hour.
- The frontend stores the access token in `sessionStorage`. This is convenient for the current local app, but browser JavaScript can access it; use HTTPS and review the token-storage approach before deployment.
- Rate limits are keyed by client IP and use the API process's default in-memory limiter storage. They are not shared across multiple API instances.
- OTP delivery is synchronous through SMTP. Configure an SMTP credential intended for application use; no delivery queue or retry worker is included.
- CORS and the API URL are configured for local development. The repository does not include a production deployment setup, automated test suite, user-management interface, or metrics editor.
- Keep secrets out of source control, restrict database credentials, and use TLS for both the website and API in any deployment.

## Build and lint

From `frontend/`:

```bash
npm run lint
npm run build
```

The backend has no configured lint or automated test command. Its modules can be syntax-checked with:

```bash
cd backend
python -m py_compile main.py database.py email_service.py otp_service.py rate_limiter.py
```
