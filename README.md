# Island Ride · Andaman MTB rentals

React and FastAPI rental platform for bike listings, route discovery, booking requests and day to day rental management.

## Project layout

- `frontend/`: React, TypeScript, Vite, Tailwind CSS, React Router, Framer Motion and Lucide icons.
- `backend/app/`: FastAPI, SQLAlchemy, Pydantic validation and JWT protected administration.
- `backend/mtb_rental.db`: SQLite development database. Existing records are retained; Alembic migrations are additive.
- PostgreSQL is supported through `DATABASE_URL`.

## Run locally

Use Node.js 20+ and Python 3.10+.

1. Configure the API environment:

   ```powershell
   cd backend
   Copy-Item .env.example .env
   ```

   Set a private `SECRET_KEY` (at least 32 random characters) and a unique `ADMIN_PASSWORD`. Keep `.env` out of source control. In PowerShell, generate a key with:

   ```powershell
   [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(48))
   ```

2. Install backend packages and start FastAPI:

   ```powershell
   cd backend
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   python -m pip install -r requirements.txt
   python -m uvicorn app.main:app --reload
   ```

3. Configure the frontend by copying `frontend/.env.example` to `frontend/.env` and setting `VITE_API_URL` if the API is not at `http://localhost:8000`. Set `VITE_WHATSAPP_NUMBER` and `VITE_CONTACT_EMAIL` only after confirming the business contact details.

4. Install packages and start Vite:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

   Open <http://localhost:5173>. FastAPI documentation is at <http://localhost:8000/docs>.

## Pages

- `/`, `/about`, `/bikes`, `/bikes/:id`, `/routes`, `/routes/:id`, `/pricing`, `/booking`, `/my-bookings`, `/gallery`, `/reviews`, `/faq`, `/contact`, `/privacy-policy`, `/terms`.
- `/admin` and `/admin/login` are the protected owner dashboard and login.
- Hosting must rewrite unknown frontend paths to `index.html` so direct visits and refreshes on React Router pages work.

## Existing and added functionality

- Public bike and route records, with editable bike specifications and route verification notes.
- Booking request workflow with server side validation, pricing estimate, overlap checks, pending approval and one time private lookup codes.
- Customer booking lookup and cancellation using the private code; no customer directory or public phone lookup is exposed.
- Admin booking filters and status changes, bike pricing and image settings, route CRUD, review moderation, gallery management and contact inbox.
- Admin image uploads accept JPG, PNG and WebP up to 5 MB. Files are saved under `backend/uploads/` and served from `/uploads/`.
- Contact messages and customer reviews are stored in the database. Reviews remain hidden until approved.
- On startup, the API creates new tables and applies additive migrations for the extra bike, route and booking fields. It does not drop or reset existing data.

## Business details to configure

- Replace sample stock photography with authorized Island Ride imagery.
- Set actual bike specifications and rates in `/admin` before opening bookings. Rates and deposits remain unset until the owner configures them.
- Route distance, duration, terrain, difficulty and road conditions remain marked “To be verified”. Check local access and safety before publishing.
- Add the business email and WhatsApp number to the frontend environment. No reviews are fabricated; public reviews appear only after admin approval.
- Review and replace the privacy and terms templates with the final business policies before launch.

## Production checklist

- Set `ENVIRONMENT=production`, a unique `SECRET_KEY` of at least 32 characters, and a unique admin password. The API rejects the insecure example secret and password in production mode.
- For an existing database, sign in at `/admin`, use **Change admin password**, then restart with production settings. Startup also rejects the saved example password.
- Use PostgreSQL, HTTPS, backups, monitoring, and narrowly scoped `CORS_ORIGINS`.
- Persist and back up `backend/uploads/`; configure your reverse proxy to serve `/uploads/` and route API requests correctly.
- Add rate limiting and an email/SMS provider before relying on automated customer communications. Contact forms are stored in the admin inbox; they do not send email.
- Configure accurate booking, cancellation, privacy and payment processes. The app does not collect payments.

## Booking behavior

- Pickup times are interpreted as India Standard Time and stored in UTC.
- Pending and approved bookings hold their bike/time slot. Rejected and cancelled bookings release the slot.
- The API rechecks time conflicts on request creation and administrator approval. Database level exclusion locks should be added before high volume concurrent bookings.
- Booking lookup codes are generated once and stored as SHA-256 hashes. Customers should save the code shown after submission; it cannot be recovered by the admin.
- Estimated revenue sums approved and completed quoted rates. It does not represent collected payments.

## Database migrations

The backend uses SQLAlchemy models and Alembic. From `backend` with its virtual environment active, apply schema updates with:

```powershell
alembic upgrade head
```

The first migration creates missing tables and adds the fields used by the current application without dropping existing rows. Back up the database before production schema changes. For an existing installation, keep the SQLite file in place; set `DATABASE_URL` to a PostgreSQL URL only after taking a backup and explicitly migrating the data. Changing the URL alone points the app at a different, empty database; it does not copy records.

## Audit and request protection

Successful admin login, password changes, booking status changes and bike, route, gallery and review changes are written to `audit_logs`, available at `GET /api/admin/audit-logs`. Sensitive public form and login endpoints have a small in-process IP rate limit. Run one API worker behind a trusted reverse proxy for these limits to be meaningful; use a shared store such as Redis for multi-worker production deployments. The audit log records administrative actions only; it does not record customer message contents or passwords.

## Current scope and operational limits

The dashboard is a protected owner console at `/admin`, rather than a separate route for each requested management category. The current schema supports bikes, routes, bookings, reviews, gallery images, contact enquiries, admins and audit logs. It does not yet implement customer accounts, payments, rental checkout records, editable site settings, pricing plans independent of each bike, or audit pagination. Payment confirmation is not implemented and revenue shown is an estimate, not collected funds. Booking overlap checks are application-level checks and can still race when simultaneous requests arrive; use a PostgreSQL exclusion constraint or serialized booking transaction before high-concurrency launch. These are known remaining items, not verified features.

## Source review report

See [PROJECT_AUDIT.md](PROJECT_AUDIT.md) for the file-by-file findings, severity, fixes and limitations from this implementation pass.
