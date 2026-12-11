# Island Ride implementation and security review

Reviewed source files in `frontend/src`, `backend/app`, configuration and project documentation. Findings reflect static source inspection and the build/runtime checks noted below; unexecuted behavior is not described as tested.

| File / area | Finding | Severity | Why it matters | Resolution |
|---|---|---:|---|---|
| `backend/app/main.py` | No throttling on login or anonymous booking, lookup, review and contact submissions | High | Password guessing and form abuse could consume server resources | Fixed with per-IP in-process limits and 429 responses. Multi-worker deployments need a shared limiter. |
| `backend/app/main.py`, `backend/app/models.py` | No persistent record of administrator changes | Medium | Owner actions could not be reviewed after the fact | Fixed for login, password changes, booking states, bikes, routes, gallery and reviews using `audit_logs`. |
| `backend/app/main.py` | Schema was changed by ad hoc startup `ALTER TABLE` statements and `create_all` | High | Schema history and deployment updates were hard to reproduce | Added Alembic config and additive migration. Legacy startup additions remain for compatibility; prefer `alembic upgrade head` for controlled upgrades. |
| `backend/app/main.py` | Booking conflict check is read-then-write, without a DB lock/constraint | High | Concurrent requests can reserve overlapping time slots | Not fully fixed. Existing conflict checks remain; document PostgreSQL exclusion/serialization requirement before high volume. |
| `backend/app/main.py` | Login and customer form errors/status do not use CSRF tokens | Medium | Current API uses bearer auth and JSON; browser cookie CSRF exposure is reduced, but origin policy remains important | CORS remains allow-list based. No cookie auth or CSRF token flow is implemented. |
| `backend/app/security.py` | JWT uses HS256 and eight-hour bearer tokens | Medium | Secret rotation invalidates sessions; token theft remains valid until expiration/password change | Password changes invalidate existing tokens via password-hash version. Keep secret private, use HTTPS, and shorten lifetime for stricter deployments. |
| `backend/app/database.py`, `backend/.env.example` | Development has a known sample admin password and weak sample secret | High if exposed | Anyone with access to those values could sign in if the app is exposed | Production startup rejects known placeholders. Set unique values in an untracked `.env`; never expose backend settings to Vite. |
| `backend/app/main.py` uploads | Uploads validate extension, MIME, size and magic bytes; generated filenames avoid traversal | Medium | Static uploads are public and image parsing/decompression limits are not checked | Existing checks retained. Upload processing is not re-encoded; store uploads on a non-executable volume and keep size limits. |
| `backend/app/main.py` | Public review and contact APIs accept unauthenticated submissions | Medium | Expected public functionality can be abused for spam | Basic rate limiting added. CAPTCHA/email verification and moderation remain operational follow-ups. |
| `backend/app/models.py` | Customers are embedded in bookings; payments, rental records, website settings and bike specs are not normalized entities | Medium | Requested future workflows need a larger relational model | Not implemented in this pass; no real customer/payment data was invented. |
| `backend/app/main.py` | Summary “revenue” is computed from quotes for approved/completed bookings | Medium | It is not evidence of payment collection | UI/documentation now characterize it as estimated revenue; payment gateway integration is absent. |
| `backend/app/main.py` | Admin provides booking, bike, route, gallery, review and contact tools, but not every requested separate admin route/section | Medium | Requested report/settings/customer/payment management is incomplete | Existing useful admin preserved; remaining sections are listed in README. |
| `frontend/src/App.tsx` | Single large component file contains routing, public pages and the owner console | Low | Harder to maintain and test independently | Not refactored to avoid a broad rewrite unrelated to immediate security fixes. |
| `frontend/src/api.ts` | Central API base URL and consistent error handling already exist | Low | No issue found in inspected request path | Existing service retained; request timeout and API errors are surfaced. |
| `frontend/src/App.tsx` | Some hero imagery is remote stock photography and public content includes sample route/bike descriptions | Medium | May be mistaken for actual business information or authorized photography | No fabrication was added. Replace sample imagery/details and verify local route facts before launch. |
| `frontend/.env.example`, `backend/.env.example` | Frontend config contains public values only; backend example is excluded by `.gitignore` pattern `.env` | Low | Vite variables are public at build time | Keep secrets only in backend environment; set actual contact details before launch. |
| `frontend/package.json` | Dependencies use `latest` for core packages | Medium | Reinstalls can change behavior unexpectedly | Not changed because the lockfile already defines resolved versions; pin package ranges before a controlled release. |
| `backend/requirements.txt` | Alembic was missing | Medium | Reproducible schema migrations could not run | Fixed by adding Alembic dependency and migration configuration. |
| `backend/.venv` | Existing virtual environment references a missing Python 3.10 interpreter | High for verification | Backend cannot currently be launched or tested with that environment | Not modified; install a supported Python and recreate the environment using README commands. |

## Verification performed

- Frontend `npm run build` was attempted. It was blocked by an existing Vite build lock (`PID 18804`); the follow-up attempt reported the same lock. No successful frontend build is claimed.
- Backend compile/tests could not run: the `.venv` interpreter resolves to a missing Python 3.10 path, and no system Python is registered with the Windows launcher.
- No API integration tests were run. The current project has no backend test suite.

## Remaining release work

Implement and test PostgreSQL concurrency protection, full Alembic history for future revisions, shared-store rate limiting, customer/payment/rental/settings entities and screens, payment verification integration, pagination and broader API tests. Do not expose the service publicly until production secrets, HTTPS, backups, trusted CORS origins, and actual business content are configured.
