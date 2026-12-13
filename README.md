# USTC Cover Page Generator — University of Science and Technology Chittagong

Free cover page generator for students of the **University of Science and Technology Chittagong (USTC)**. Creates assignment, lab report, lab index, group project and proposal covers in USTC's real format — with teacher/course auto-suggest, live A4 preview, PDF/JPG download, and cover + assignment PDF merge.

🔗 **Live:** https://ustccover.netlify.app · https://ustccover.vercel.app
🔗 **API:** https://ustc-cover.onrender.com/api/health

> No account and no field is mandatory — use it completely anonymously. Accounts are only for saving covers, drafts and history.
> Unofficial student project — not affiliated with USTC.

---

## Features

- 5 cover types: Assignment, Lab Report, Lab Index, Group Project, Proposal
- 2 designs: Premium (matches the approved USTC sample) and Classic
- Teacher & course auto-suggest from real USTC data (every field is also free text)
- Download PDF / JPG — identical output on phone and PC
- Attach an assignment PDF and download one merged PDF (max 20 MB)
- Guest mode, saved covers, drafts, history, profile auto-fill
- Admin panel: teachers, courses, broadcasts, student requests, users, stats
- Notification bell in the header — broadcasts/feature updates with an unread dot
- Student requests with pending / reviewing / solved status in the admin panel
- AI (Gemini): "Teacher not listed?" search on the Create page (verified teachers auto-add; the rest go to admin for verification), admin AI teacher/course refresh, and AI-written notifications — add/update only, nothing is ever deleted
- Glassmorphism landing page with real campus photos
- Share-with-class link (course/teacher details only, never personal info), logo watermark on/off, preview zoom, Fill sample / Clear form, FAQ
- Forgot password: email reset link (Brevo) plus admin manual reset from the Users tab (temporary password is emailed to the student automatically and only opens the set-new-password page); soft email verification on signup (account works immediately, verified accounts show an "Email verified ✓" badge); university email recommended, not mandatory
- Login brute-force guard: 10 failed attempts per IP + email in 15 minutes
- Admin duplicate check: finds similar teachers/courses in a department — keep both, remove one, or remove all
- Every cover carries a small credit line with the address of the site it was made on
- Hosted on both Netlify and Vercel — the header shows both addresses

## Data

48 teachers · 588 courses · 10 departments — from the official site **ustc.ac.bd**.

| Department | Teachers | Courses |
|---|---:|---:|
| Computer Science and Engineering | 11 | 81 |
| Electrical and Electronic Engineering | 6 | 65 |
| Electronics and Telecommunication Eng. (EIT) | 0 | 64 |
| Pharmacy | 7 | 71 |
| Biochemistry and Biotechnology | 5 | 47 |
| Business Administration | 4 | 175 |
| Finance and Banking | 3 | 47 |
| English Language and Literature | 4 | 0 |
| Public Health | 4 | 38 |
| Science (Allied) | 4 | 0 |
| **Total** | **48** | **588** |

ETE publishes no teacher list and English / Science publish no course list on the official site — those lists are empty, and the form still accepts free text.

## Tech Stack

| Part | Tech |
|---|---|
| Frontend | React + Vite + Tailwind CSS |
| Backend | Node.js + Express |
| Database | MongoDB Atlas (Mongoose) |
| Auth | bcrypt + JWT, student / admin roles |
| Hosting | Netlify + Vercel (frontend), Render (backend) |

---

## Run Locally — Step by Step

1. Install Node.js 18+ and get a free MongoDB Atlas connection string.
2. Backend:
   ```bash
   cd backend
   cp .env.example .env   # fill in your values (see below)
   npm install
   npm start              # http://localhost:5000
   ```
3. Frontend (new terminal):
   ```bash
   cd frontend
   npm install
   npm run dev            # http://localhost:5173
   ```
4. Open http://localhost:5173 — done.

## Environment Variables (`backend/.env`)

| Variable | Description |
|---|---|
| `PORT` | API port (default 5000) |
| `MONGODB_URI` | Atlas connection string, database name `ustc-cover` |
| `JWT_SECRET` | Token secret — generate: `openssl rand -hex 32` |
| `ADMIN_EMAIL` | Admin login email |
| `ADMIN_PASSWORD` | Admin login password (strong) |
| `GEMINI_API_KEY` | Google Gemini key for the AI features (optional — AI stays off without it) |
| `GEMINI_MODEL` | Gemini model (default `gemini-3.5-flash-lite`) |
| `EXA_API_KEY` | Optional — Exa key (exa.ai) for AI official-site search |
| `BREVO_API_KEY` | Optional — Brevo key for password-reset email (needs Transactional email = All permission; deactivate Brevo IP blocking, Render IPs change) |
| `BREVO_SENDER_EMAIL` | Optional — verified Brevo sender email |
| `SITE_URL` | Optional — site address used in reset links (default https://ustccover.vercel.app) |

**AI key setup:** get a free Gemini key from Google AI Studio and a free Exa key from exa.ai → Render → your backend service → Environment → add `GEMINI_API_KEY` and `EXA_API_KEY` → save (it redeploys). Locally, put them in `backend/.env`. Never put keys in code. (Exa searches only ustc.ac.bd; Gemini extracts the data — Gemini Search grounding is paid-tier only.)

Admin login works only with these values. Never commit `.env`.

---

## Deploy — Step by Step

**Backend (Render)**
1. New Web Service from this repo → Root Directory: `backend`
2. Build: `npm install` · Start: `npm start`
3. Add the env variables above → Deploy

**Frontend (Netlify)**
1. Import the repo → Base directory: `frontend`
2. Build: `npm run build` · Publish: `dist` (`netlify.toml` is already set)

**Frontend (Vercel)**
1. Import the repo → Root Directory: `frontend`
2. Framework: Vite (auto) → Deploy (`vercel.json` is already set)

**Database (Atlas)**
1. Create a free cluster + database user
2. Allow network access `0.0.0.0/0`
3. Put the connection string in `MONGODB_URI`

## Update Teacher / Course Data — Step by Step

On every boot the backend add-only syncs `backend/data/*.json` into MongoDB: new teachers/courses are inserted, existing rows are never deleted or overwritten. To add data via JSON:

1. Add entries to `backend/data/teachers.json` or `courses.json` (keep the same copy in `frontend/src/data/`)
2. Push to GitHub
3. Render → Manual Deploy → Deploy latest commit (the sync runs on boot)
4. Check https://ustc-cover.onrender.com/api/health

Teachers and courses added from the admin panel or the AI tools are stored in the database and survive restarts. (Editing an existing JSON entry does not overwrite the database row — edit it in the admin panel instead.)

---

## API (base: `/api`)

| Endpoint | What |
|---|---|
| `GET /health` · `/stats` | Status, counts |
| `GET /departments` · `/teachers` · `/courses` | Public lists (`?department=` filter) |
| `POST /auth/register` · `/auth/login` | Account |
| `GET/PUT /auth/me` · `/auth/profile` | Profile |
| `GET/POST /covers` · `DELETE /covers/:id` | Saved covers |
| `POST /requests` | Student suggestion / update / teacher-add / course-add request |
| `POST /ai/find-teacher` | AI teacher search (guest allowed, rate-limited) |
| `GET/POST/PUT/DELETE /admin/*` | Admin: stats, users, teachers, courses, departments, requests (incl. status), broadcasts |
| `POST /admin/ai/refresh` · `/admin/ai/notification` | Admin AI data refresh / notification writer |
| `POST /auth/forgot-password` · `/auth/reset-password` | Password reset by email link (1-hour, single-use token) |
| `POST /auth/verify-email` · `/auth/resend-verification` | Soft email verification (24-hour link) |
| `POST /admin/users/:id/reset-password` | Admin sets a temporary password for a student |
| `POST /admin/duplicates` | Likely duplicate teachers/courses, grouped for admin review |

## Notes

- Storage is text-only: covers are stored as data, never as files. The assignment PDF is merged in the browser and never uploaded.
- Downloads work with an empty form and no login — by design.

## Author

**Gazi Shaharabi Anwar Tuhin** — https://www.stuhin.tech · GitHub: ShaharabiTuhin · LinkedIn: /in/shaharabi
