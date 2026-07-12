# Վիտա Կլինիկա — Կլինիկայի կառավարման համակարգ

Full clinic management web app for a general/family medicine clinic. Armenian UI, AMD (֏) currency.

**Stack:** Next.js (App Router, TypeScript) · Tailwind CSS · Prisma · SQLite

## Modules

| Module | Route | Description |
|---|---|---|
| Գլխավոր (Dashboard) | `/` | Today's appointments, visits, revenue, low-stock & unpaid alerts |
| Հիվանդներ (Patients + EMR) | `/patients` | Registry, medical card, visit history with vitals/diagnosis (ICD-10), prescriptions, printable visit summary, document uploads |
| Ընդունելություններ (Appointments) | `/appointments` | Day view per doctor, booking, status flow (scheduled → arrived → in progress → completed / cancelled / no-show) |
| Լաբորատորիա (Lab) | `/lab` | Test catalog, orders, result entry with normal/low/high flags, printable result sheet |
| Հաշիվներ (Billing) | `/billing` | Invoices from the price list, partial/full payments (cash/card/transfer), printable receipt |
| Ծառայություններ (Services) | `/services` | Price list management (admin) |
| Պահեստ (Inventory) | `/inventory` | Medicines & supplies, stock in/out/adjust movements, low-stock and expiry alerts |
| Հաշվետվություններ (Reports) | `/reports` | Monthly revenue, visits by doctor, payment methods, top services (admin) |
| Աշխատակիցներ (Staff) | `/staff` | User management, roles, password reset (admin) |

## Getting started

```bash
npm install
npx prisma migrate dev   # creates prisma/vita-clinic.db
npm run db:seed          # demo staff, price list, lab tests, patients
npm run dev
```

## Accounts

Seeded usernames: `admin`, `doctor`, `kardiolog`, `mankabuyzh`, `reception`.
Passwords are **not** stored in this file — set fresh ones with:

```bash
npm run passwords:reset   # prints new strong passwords ONCE
```

Individual passwords can also be changed by the admin on the **Աշխատակիցներ** page.

## Workflow features

- **Patient picker** — type-ahead search (name / phone / card №) on every booking, invoice, and lab form.
- **My Day** — doctors' dashboard shows only their own appointments and visits.
- **Week view** — Օր/Շաբաթ toggle on the appointments page.
- **Follow-up shortcuts** — +1 week / +2 weeks / +1 month buttons on each visit prefill a new booking with the same patient and doctor.
- **Lab auto-billing** — completing a lab order automatically creates an invoice from the test price list (linked on the order page).
- **Call list** — Զանգերի ցուցակ: tomorrow's appointments with phone numbers and SMS-reminder status.
- **Excel exports** — CSV downloads for patients and invoices (`/api/export/...`, Excel-compatible with Armenian text).

## SMS reminders

- Automatic reminders go out ~1 day before each scheduled appointment (patients with a phone number, one reminder per appointment). Manual send: button on the appointment page. Log: **SMS** page (admin/reception).
- Default is **test mode** (`SMS_PROVIDER="log"`): messages are recorded but not sent. For real sending set `SMS_PROVIDER="twilio"` + `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `SMS_FROM` in `.env`. A local Armenian provider can be added as one more case in `src/lib/sms.ts`.

## PDF exports

- Visit summary, invoice, and lab results pages have a **⬇ Ներբեռնել PDF** button (`/api/pdf/visit|invoice|lab/[id]`, auth-checked).
- Armenian text renders via embedded DejaVu Sans (`fonts/`). PDF amounts use «դր.» (DejaVu lacks the ֏ glyph).

## Production deployment (clinic PC)

1. **Secrets** — set a random `SESSION_SECRET` in `.env`; run `npm run passwords:reset` and hand passwords out on paper.
2. **Backups off-machine** — set `BACKUP_DIR` in `.env` to a second disk or synced folder (e.g. `E:/vita-clinic-backups`); daily snapshots land there automatically.
3. **Build & autostart** — `npm run build`, then from an **admin** PowerShell: `powershell -ExecutionPolicy Bypass -File deploy\install-autostart.ps1`. The app starts at boot on port 3000 and restarts on crashes.
4. **Network** — keep it LAN-only (don't port-forward). If you must expose it, put it behind an HTTPS reverse proxy (Caddy is the easiest) and set `COOKIE_SECURE="true"`.
5. **Legal limits** — invoice printouts are *not* fiscal receipts (use the clinic's ՀԴՄ device), and there is no ARMED e-health integration; reporting to ARMED stays manual.

## Hardening

- **Login throttling** — 5 failed attempts lock the username for 15 minutes.
- **Audit log** — every significant action (logins incl. failed, patient edits, visits, invoices, payments, lab, stock, staff changes) is recorded; admins see it on the **Մատյան** page.
- **Race-safe numbering** — invoice/card number collisions from simultaneous saves retry automatically.

## Safety features

- **Double-booking prevention** — booking a doctor into an overlapping slot is rejected with the conflicting time shown.
- **Server-side permissions** — module access is enforced in pages *and* server actions (`src/lib/authz.ts`): billing/services → admin + reception; inventory → admin + nurse; clinical records (visits, lab results) → admin + doctors + nurses; reports/staff → admin only.
- **Automatic backups** — a consistent SQLite snapshot (`VACUUM INTO`) lands in `backups/` daily while the server runs (last 30 kept). Manual: `npm run db:backup`. Point `backups/` to a synced/second drive for real durability.

## Notes

- Database file: `prisma/vita-clinic.db` (SQLite).
- Uploaded patient documents are stored in `uploads/` (served through an auth-checked API route).
- Printable pages (visit summary, invoice receipt, lab results) hide the app chrome automatically via CSS `@media print`.
