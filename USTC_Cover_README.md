# USTC Cover Page Generator — University of Science and Technology Chittagong

A free cover page generator built for the students of the **University of Science and Technology Chittagong (USTC)** — Foy's Lake, Zakir Hossain Road, Chattogram 4202, Bangladesh. It generates assignment covers, lab report covers, lab index pages and group project covers in USTC's real cover format — with teacher & course auto-suggest, a live A4 preview, one-click PDF/JPG download, and the option to merge the cover with the assignment PDF into a single print-ready file.

🔗 **Live site:** https://ustccover.netlify.app
🔗 **Backend API:** https://ustc-cover.onrender.com/api/health

> **Use it completely anonymously.** No account and no field is mandatory — anyone can open the site, fill in as much or as little as they want, and download a cover. Nothing you type is stored anywhere unless you sign in and choose to save it, and your assignment PDF is merged in your own browser, never uploaded. Accounts exist only for saving covers, drafts and history.

> **Disclaimer:** This is an independent student project. It is **not officially affiliated with USTC**.

---

## Table of Contents

- [Features](#features)
- [The Cover Formats](#the-cover-formats)
- [Data — Teachers & Courses](#data--teachers--courses)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started (Local Development)](#getting-started-local-development)
- [Environment Variables](#environment-variables)
- [How Seeding Works](#how-seeding-works)
- [API Reference](#api-reference)
- [Deployment](#deployment)
- [Security Notes](#security-notes)
- [Author](#author)

---

## Features

### For students
- **4 cover types** — Assignment, Lab Report, Lab Index (with a dynamic experiment table) and Group Project (with a member list).
- **2 designs** — *Premium*, which matches the approved USTC sample cover, and *Classic*, a plainer single-frame variant. Switch between them with one tap.
- **Live A4 preview** — the cover updates as you type and is automatically fitted to exactly one A4 page, however many lab-index rows or group members you add.
- **Teacher & course auto-suggest** — start typing and pick from the real USTC teacher list and your department's course list; designation, course code and title fill in automatically. Every field is also free text, so nothing ever blocks you — important for departments whose lists are not published.
- **Download as PDF or JPG** — print-quality (3× resolution) output that looks **identical on phone and PC** (see [Export engine](#export-engine)).
- **Merge cover + assignment PDF** — attach your assignment PDF (up to 20 MB) through a clear tap-to-attach box that shows the chosen file's name and size, and download one combined PDF: cover first, assignment after it. Scanner-app PDFs that are flagged as "encrypted" are handled automatically.
- **Semester picker** — Spring/Fall + year (USTC runs Spring and Fall only), plus 1st Year 1st Semester – 4th Year 2nd Semester options.
- **Guest mode / anonymous use** — no login, no required fields; download works with a completely empty form.
- **Accounts (optional)** — register to save covers, keep drafts, and re-download or re-edit anything from your history. Your profile (name, contact, roll, department, semester, section, batch) auto-fills every new cover.

### Admin panel (`/admin`, admin role only)
- Dashboard statistics — users, saved covers, downloads, teachers, courses.
- Teacher, course and department management (add / edit / delete, with search).
- **Broadcasts** — post an announcement that appears as a banner on the home page; create, activate, deactivate, delete.
- **Requests inbox** — students can send suggestions and requests (e.g. "my teacher is missing"); admins review them in the Requests tab.
- User management with role change (student ↔ admin).

### Landing page
- Glassmorphism design in USTC's green + navy theme over real campus photos (main academic building, courtyard, convocation, graduates), frosted-glass panels and cards, a campus gallery, live site statistics and the anonymous-use notice right in the hero.

---

## The Cover Formats

### Premium (the approved sample design)
- Times New Roman throughout, a large centred crest, the university name in Title Case with a green rule under the header, and a **green double-rule frame** with a small faint watermark crest
- Document title **left-aligned and letter-spaced** (e.g. `LAB REPORT – 04`), no underline
- Two-column label : value course rows; the Assignment Title / Experiment Name is printed in green
- **Submitted To** in a black-bordered box — heading, box and every line inside it **centre-aligned**, so a long designation wraps centred exactly like the sample:
  ```
  SUBMITTED TO :
  Dr. Hadaate Ullah
  Associate Professor and Dean, Faculty of Science, Engineering & Technology,
  Dept. of CSE, USTC
  ```
- **Submitted By** rows — NAME, **CONTACT NO**, ROLL NO, SEMESTER, SECTION, DEPARTMENT (there is no Batch line on the printed cover)
- **Date of Submission** bottom-left in DD/MM/YYYY, **Remark box** bottom-right
- Empty fields print as dotted blanks, exactly as on the sample

### Classic
- A plainer single navy frame, centred title with underline, one-line `LABEL : value` rows and a centred Submitted To block (no box, no watermark).

Both designs share an **extra-wide left margin**, so the stapler pin never covers any text, and both fit to exactly one A4 page.

---

## Data — Teachers & Courses

All seed data comes from the public USTC website (**ustc.ac.bd**) — department pages, faculty lists and official curriculum PDFs — captured in December 2026. Nothing was invented: where a designation could not be verified from a published page it is stored empty, and unverified emails are omitted.

| Department | Teachers | Courses |
|---|---:|---:|
| Computer Science and Engineering (CSE) | 11 | 81 |
| Electrical and Electronic Engineering (EEE) | 6 | 65 |
| Electronics and Telecommunication Engineering — B.Sc. in EIT (ETE) | — | 64 |
| Pharmacy | 7 | 71 |
| Biochemistry and Biotechnology | 5 | 47 |
| Business Administration (BBA) | 4 | 175 |
| Finance and Banking | 3 | 47 |
| English Language and Literature | 4 | — |
| Public Health (MPH) | 4 | 38 |
| Science (Allied) | 4 | — |
| **Total** | **48** | **588** |

**Known gaps (intentional):**
- **ETE teachers: none published.** USTC publishes no ETE faculty list, so that teacher list is empty — students type the name manually, and an admin can add ETE teachers from `/admin` at any time.
- **English courses: not published as a list.** The English curriculum PDF contains only the programme structure (BA Hons: 141 credits / 47 courses; MA: 10 courses / 30 credits) and lists no course codes or titles, so English seeds with an empty course list. Science (Allied) likewise publishes no course list.
- **Code conventions:** codes are kept exactly as printed in the curricula, including a few source duplicates where one code carries two titles; only identical code+title pairs were de-duplicated. Biochemistry codes are stored compactly as `BB 111` (the printed BNQF form `051 - BB - 111` minus the programme prefix — the same normalisation used for EIT), while BBA/Finance/MBM codes have no short form and are kept in full BNQF form (e.g. `041-BA-101`, `041-BAF-801`, `041FIN401`, `041MBM101`), and MPH codes as `MPH 091-502`. The shared BBA/FIN/MBM curriculum document was split so the BBA list holds the BBA + MBA programmes and the Finance list holds the BBA Finance major, the MBA Finance major and the whole MBM programme.
- Two source errors were resolved from the PDFs' own internal evidence: the BBA core table lists `041-BA-405` twice (Introduction to Finance and Operations Research) — the semester-wise distribution shows 405 = Introduction to Finance and 406 = Operations Research, which is what is stored; the MPH elective list prints `MPH 091-5162` for Public Health Policy, but the same PDF's mapping table gives Public Health Policy = 091-5192 and Community Nutrition = 091-5162, so it is stored as `MPH 091-5192`.
- USTC publishes **no student email domain and no student ID format**, so registration accepts any email and all cover fields are free text.

**Curriculum sources:** [CSE](https://ustc.ac.bd/wp-content/uploads/2022/11/Course-Curriculum.pdf) · [EEE](https://ustc.ac.bd/wp-content/uploads/2022/12/B.Sc_.-in-EEE-Curriculum-and-Courses.pdf) · [EIT](https://ustc.ac.bd/wp-content/uploads/2023/06/EIT-Course-Curriculum.pdf) · [Pharmacy](https://ustc.ac.bd/pharmacy-curriculum-and-courses/) · [Biochemistry](https://ustc.ac.bd/wp-content/uploads/2022/12/Course-Curriculum-DBB.pdf) · [BBA / MBA / MBM](https://ustc.ac.bd/wp-content/uploads/2026/03/Curriculum-and-Courses-BBA-MBA-and-MBM.pdf) · [MPH](https://ustc.ac.bd/wp-content/uploads/2024/07/OBE-Curriculum-of-MPH-USTC-Final-for-Student-Handbook.pdf)

The same seed files are bundled in `frontend/src/data/`: the frontend uses the API when it responds and falls back to the bundled copy when the backend is unreachable or returns nothing — so even a frontend-only deploy still shows department names and suggestions.

**Logo note:** the supplied crest PNG had its checkerboard background baked into the pixels (no real transparency); it was cleaned by converting near-white/light-grey pixels to transparency, so the crest sits cleanly on white in the header, the cover and the exports. The wide wordmark in the site header was cropped from the supplied screenshot the same way.

---

## Tech Stack

**Frontend** — React 19 + Vite + Tailwind CSS 4, React Router
**Backend** — Node.js + Express, MongoDB with Mongoose, bcryptjs password hashing, JSON Web Tokens (7-day sessions)
**Hosting** — Netlify (frontend) · Render (backend) · MongoDB Atlas (database)

### Export engine

The PDF/JPG export is deliberately device-independent. The on-screen preview is shrunk with a CSS transform to fit the screen, so the exporter never captures the live preview. Instead it:

1. clones the cover sheet at its natural, unscaled A4 size into an off-screen holder,
2. inlines the crest image as a data URL (mobile browsers intermittently drop images otherwise),
3. renders with the browser's own layout engine (`html-to-image`), with an `html2canvas` fallback on the same unscaled clone,
4. verifies the render (blank-check + crest-presence check) before producing the file, and
5. merges with the assignment PDF via `pdf-lib`, tolerating scanner-app PDFs that are incorrectly flagged as encrypted.

Result: the downloaded cover matches the preview exactly, on any device.

---

## Project Structure

```
ustc-cover/
├── backend/
│   ├── data/                 # Seed data (JSON) — departments, teachers, courses
│   ├── src/
│   │   └── server.js         # Express API: auth, covers, admin, requests, broadcasts
│   ├── .env.example          # Copy to .env and fill in (never commit .env)
│   └── package.json
├── frontend/
│   ├── public/               # USTC crest + wordmark, favicon, campus photos
│   ├── src/
│   │   ├── components/       # CoverPreview, Header, Footer, BroadcastBanner, LogoLockup
│   │   ├── pages/            # Landing, Create, Login, Register, Profile, History, Requests, Admin
│   │   ├── lib/              # API client, auth, PDF/JPG export engine
│   │   └── data/             # Frontend copy of the seed data (offline fallback)
│   ├── netlify.toml          # Netlify build + /api proxy to the backend
│   └── package.json
└── README.md
```

---

## Getting Started (Local Development)

**Prerequisites:** Node.js 18+ and a MongoDB connection string (a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster works).

```bash
# 1. Backend (terminal 1)
cd backend
cp .env.example .env        # fill in your values (see below)
npm install
npm start                   # API on http://localhost:5000

# 2. Frontend (terminal 2)
cd frontend
npm install
npm run dev                 # site on http://localhost:5173
```

Open http://localhost:5173 — the Vite dev server proxies `/api` to the backend automatically. For a production build of the frontend: `npm run build` (output in `frontend/dist/`).

**Admin login** is created from the `ADMIN_EMAIL` / `ADMIN_PASSWORD` values in `backend/.env` — there is no default admin account in the code or the database. Sign in with that email/password and you land in the `/admin` panel.

---

## Environment Variables

`backend/.env` (see `backend/.env.example`):

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | Port for the API server (default `5000`) |
| `MONGODB_URI` | Yes | MongoDB connection string, including the database name (e.g. `...mongodb.net/ustc-cover`) |
| `JWT_SECRET` | Yes | Long random secret used to sign login tokens — generate with `openssl rand -hex 32` |
| `ADMIN_EMAIL` | Yes | Email of the admin account |
| `ADMIN_PASSWORD` | Yes | Password of the admin account (use a strong one) |

⚠️ Never commit `.env` to Git, and never paste these values into chats or screenshots — anyone who has them controls the site and its database.

---

## How Seeding Works

On its **first run** (empty collections), the backend seeds MongoDB from `backend/data/departments.json`, `teachers.json` and `courses.json`. After that, the database is the source of truth:

- teachers and courses added or edited through the **admin panel persist in MongoDB** and survive redeploys,
- to re-seed from the JSON files, empty the corresponding collection (`teachers` / `courses` / `departments`) in MongoDB Atlas and restart the backend — it seeds again on the next boot.

User accounts, saved covers and requests live in their own collections and are never touched by seeding.

**Storage is text-only:** the database stores cover *information* (names, courses, dates…), never uploaded files or generated PDFs. The assignment-PDF merge happens entirely in the student's browser, and the attached file is cleared as soon as the download finishes.

---

## API Reference

Base URL: `/api` · Auth: `Authorization: Bearer <JWT>` where required.

| Method & path | Auth | Description |
|---|---|---|
| `GET /api/health` | — | Service status + teacher/course counts |
| `GET /api/departments` | — | All departments |
| `GET /api/teachers` | — | Teacher list (filter with `?department=`) |
| `GET /api/courses` | — | Course list (filter with `?department=`) |
| `GET /api/stats` | — | Public site statistics |
| `GET /api/broadcasts/active` | — | Currently active announcement banner |
| `POST /api/auth/register` | — | Create a student account |
| `POST /api/auth/login` | — | Log in, returns a JWT |
| `GET /api/auth/me` | ✔ | Current user's profile |
| `PUT /api/auth/profile` | ✔ | Update profile details |
| `GET /api/covers` | ✔ | My saved covers & drafts |
| `POST /api/covers` | ✔ | Save a cover or draft |
| `DELETE /api/covers/:id` | ✔ | Delete a saved cover |
| `POST /api/covers/download` | — | Record a download in the statistics |
| `POST /api/requests` | ✔ | Send a suggestion / request to the admin |
| `GET /api/admin/stats` | Admin | Dashboard statistics |
| `GET /api/admin/users` | Admin | All users |
| `PUT /api/admin/users/:id/role` | Admin | Change a user's role |
| `POST /api/admin/teachers` · `PUT /api/admin/teachers/:id` · `DELETE /api/admin/teachers/:id` | Admin | Teacher management |
| `POST /api/admin/courses` · `PUT /api/admin/courses/:id` · `DELETE /api/admin/courses/:id` | Admin | Course management |
| `POST /api/admin/departments` | Admin | Add a department |
| `GET /api/admin/requests` | Admin | Student requests inbox |
| `GET /api/admin/broadcasts` · `POST /api/admin/broadcasts` · `PUT /api/admin/broadcasts/:id` · `DELETE /api/admin/broadcasts/:id` | Admin | Broadcast management |

---

## Deployment

### Backend — Render
1. Create a **Web Service** from this repository, **Root Directory:** `backend`
2. **Build Command:** `npm install` · **Start Command:** `npm start`
3. Add the environment variables from the table above
4. The service name becomes its URL (e.g. `ustc-cover` → `https://ustc-cover.onrender.com`)

### Frontend — Netlify
1. Import the same repository, **Base directory:** `frontend`
2. **Build Command:** `npm run build` · **Publish directory:** `dist`
3. `frontend/netlify.toml` already contains the build settings and proxies `/api/*` to the Render backend — if your backend URL is different, update the one line in that file and redeploy

### Database — MongoDB Atlas
Create a free cluster and a database user, then put the connection string (with the database name, e.g. `/ustc-cover`) into `MONGODB_URI`. Remember to allow network access (`0.0.0.0/0`) so Render can connect.

---

## Security Notes

- Passwords are hashed with **bcrypt**; sessions use signed **JWTs** (7-day expiry).
- Admin credentials come **only** from environment variables — no secrets exist in the source code.
- The seed JSONs contain only public information published on ustc.ac.bd.
- Generated covers and merged PDFs are produced **in the browser**; nothing a guest downloads is uploaded or stored.

---

## Author

**Gazi Shaharabi Anwar Tuhin** — Full-Stack Developer & AI Researcher

- Portfolio: https://www.stuhin.tech
- GitHub: https://github.com/ShaharabiTuhin
- LinkedIn: https://www.linkedin.com/in/shaharabi
- Google Scholar: https://scholar.google.com/citations?user=u1M6FsgAAAAJ
- ORCID: https://orcid.org/0009-0000-7030-9482

---

*An unofficial student-built tool, made with care for the students of the University of Science and Technology Chittagong. Not affiliated with the university administration.*
