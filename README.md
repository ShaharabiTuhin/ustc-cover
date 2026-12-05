# USTC Cover Page Generator

A complete cover-page generator for students of the **University of Science and Technology Chittagong (USTC)** — Foy's Lake, Zakir Hossain Road, Chattogram 4202, Bangladesh.

Build assignment covers, lab report covers, lab index pages and group project covers with a live A4 preview, real USTC department / course / teacher lists for auto-suggest, and one-click PDF / JPG / merged-PDF export.

> **Disclaimer:** This is an independent student project. It is **not officially affiliated with USTC**.

---

## Features

### Students
- **4 document types:** Assignment Cover, Lab Report Cover, Lab Index (dynamic experiment table), Group Project Cover (member list)
- **2 designs:** *Premium* — matches the approved USTC lab-report sample (Times New Roman, large centred crest, green double border frame, faint watermark logo, Submitted To in a bordered box, Date of Submission bottom-left, Remark box bottom-right) — and *Classic* (single navy frame, no watermark)
- **Lab Report fields exactly as the real USTC sample:** `LAB REPORT – <no>`, Course Code, Course Title, Experiment No, Experiment Name, Department, Submitted To (name + designation + dept), Submitted By (Name, **ID No**, **Roll No**, Semester, Section, Department), Remark box, Date of Submission in **DD/MM/YYYY**
- **Smart auto-suggest:** course code/title and teacher name/designation are suggested from the seeded USTC data for the selected department — but every field is free text, so nothing ever blocks you (important for departments whose lists are not published)
- **Semester picker:** Spring/Fall + year (USTC runs Spring and Fall only) plus 1st Year 1st Semester – 4th Year 2nd Semester options
- **Export:** Download PDF, Download JPG, or **Download Cover + Assignment PDF merged** (client-side with pdf-lib, assignment PDF max 20 MB)
- **Guest mode works fully** — no account needed to create and download
- **Free account unlocks:** save covers, drafts, cover history, and a profile (name, ID No, Roll No, department, semester, section, batch) that auto-fills every new cover
- Active admin announcements appear as a banner on the home page

### Admin (`/admin`, admin role only)
- Dashboard stats: users, saved covers, downloads, teachers, courses
- Teacher CRUD + search, course CRUD, department list / add
- Broadcast create / activate / deactivate (shown on the home page)
- User list with role change (student ↔ admin)

---

## Tech stack

| Layer | Tech |
|---|---|
| Frontend | React 19 + Vite + Tailwind CSS 4 (single SPA) |
| Export | html2canvas + jsPDF (PDF/JPG), pdf-lib (cover + assignment merge) — all client-side |
| Backend | Node.js + Express 4 |
| Auth | Email + password, bcrypt hashing, JWT (7 days), roles: student / admin |
| Storage | JSON file store (`backend/data/db.json`, created on first run) seeded from `backend/data/*.json` — **no database server needed** |

---

## Run it (macOS)

```bash
cd /Users/shaharabi/Documents/MyCode/ustc-cover-page
```

### 1. Backend (terminal 1)

```bash
cd backend
cp .env.example .env      # then edit .env — see "Admin account" below
npm install
npm start                 # http://localhost:5000
```

### 2. Frontend (terminal 2)

```bash
cd frontend
npm install
npm run dev               # http://localhost:5173
```

Open **http://localhost:5173** in your browser. The Vite dev server proxies `/api` to the backend automatically.

For a production build of the frontend: `npm run build` (output in `frontend/dist/`).

---

## Admin account

There is **no default admin password anywhere in the code**. Set it yourself in `backend/.env`:

```env
ADMIN_EMAIL=your-email@example.com
ADMIN_PASSWORD=<redacted>
JWT_SECRET=<redacted>
```

Restart the backend, then sign in with that email/password — you will land in the `/admin` panel. Keep `.env` private; never commit it.

---

## Data sources & pending data

All seeded data comes from the public USTC website (**ustc.ac.bd**) — department pages, faculty lists and official curriculum PDFs — captured December 2026. Nothing was invented: where a designation could not be verified from a published page it is stored empty, and unverified emails are omitted (only one teacher email was verified from an official USTC profile page and included).

The same seed files are also bundled in `frontend/src/data/`: the frontend uses the API when it responds, and falls back to the bundled copy when the backend is unreachable or returns nothing — so a frontend-only deploy (e.g. Netlify) still shows department names and teacher/course suggestions.

Seeded in `backend/data/`:

- **Departments (10):** CSE, EEE, ETE (B.Sc. in EIT), Pharmacy, Biochemistry & Biotechnology, Business Administration, Finance & Banking, English Language & Literature, Public Health, Science (Allied)
- **Teachers: 48** across the published faculty lists (CSE 11, EEE 6, Pharmacy 7, Biochemistry 5, BBA 4, Finance 3, English 4, Public Health 4, Science/Allied 4)
- **Courses: 588** — CSE 81, EEE 65, ETE (EIT) 64, Pharmacy 71, Biochemistry 47, Business Administration 175, Finance & Banking 47, Public Health (MPH) 38. Codes are kept exactly as printed in the curricula, including a few source duplicates where the same code carries two different titles; only identical code+title pairs were de-duplicated. Two code conventions: Biochemistry codes are stored compactly as "BB 111" (the printed BNQF form "051 - BB - 111" minus the programme prefix, the same normalisation used for EIT), while BBA/Finance/MBM codes have no short form and are kept in full BNQF form, e.g. "041-BA-101", "041-BAF-801", "041FIN401", "041MBM101", and MPH codes as "MPH 091-502".
- **How the shared BBA/FIN/MBM document was split:** the BBA department list holds the BBA programme (general education + core + Marketing/HRM/Accounting/MIS/Entrepreneurship majors) and the MBA programmes (Regular, Any Graduate, Executive — core + SCM/Marketing/HRM/MIS/Accounting majors); the Finance & Banking list holds the BBA Finance major, the MBA Finance major and the whole MBM (Master of Bank Management) programme.

### Pending / known gaps

- **ETE teachers: none published.** USTC publishes no ETE faculty list, so the ETE teacher list is intentionally empty — the form still lets students type any teacher name manually. An admin can add ETE teachers from `/admin` at any time.
- **English courses: not extractable.** The English curriculum PDF (https://ustc.ac.bd/wp-content/uploads/2022/11/Curriculum-and-Course-Details-of-BA-and-MA.pdf) contains only the programme structure (BA Hons: 141 credits / 47 courses; MA: 10 courses / 30 credits) and lists **no course codes or titles at all**, so English still seeds with an empty course list (free-text entry still works, and admins can add courses). Two source errors were resolved from the PDFs' own internal evidence and are noted here: the BBA core table lists code 041-BA-405 twice (Introduction to Finance and Operations Research) — the semester-wise distribution shows 405 = Introduction to Finance and 406 = Operations Research, which is what is stored; the MPH elective list prints code MPH 091-5162 for Public Health Policy, but the same PDF's course/PLO mapping table gives Public Health Policy = 091-5192 and Community Nutrition = 091-5162, so it is stored as MPH 091-5192. Curriculum sources used:
  - CSE — https://ustc.ac.bd/wp-content/uploads/2022/11/Course-Curriculum.pdf
  - EEE — https://ustc.ac.bd/wp-content/uploads/2022/12/B.Sc_.-in-EEE-Curriculum-and-Courses.pdf
  - EIT — https://ustc.ac.bd/wp-content/uploads/2023/06/EIT-Course-Curriculum.pdf
  - Pharmacy — https://ustc.ac.bd/pharmacy-curriculum-and-courses/
  - Biochemistry — https://ustc.ac.bd/wp-content/uploads/2022/12/Course-Curriculum-DBB.pdf
  - Business Administration / Finance & Banking / MBM — https://ustc.ac.bd/wp-content/uploads/2026/03/Curriculum-and-Courses-BBA-MBA-and-MBM.pdf
  - Public Health (MPH) — https://ustc.ac.bd/wp-content/uploads/2024/07/OBE-Curriculum-of-MPH-USTC-Final-for-Student-Handbook.pdf
- **Faculty lists reflect the published pages as captured.** If USTC updates its site, use the admin panel to add/edit teachers — admin edits persist in `db.json`.
- USTC publishes **no student email domain and no student ID format**, so registration accepts any email and the ID No field is free text.
- One real lab-report cover sample (CSE 116, Dept. of EEE) was used to define the Premium template's fields and layout.

### Logo note

The supplied crest PNG had its checkerboard background **baked into the pixels** (no real transparency). It was cleaned by converting near-white/light-grey pixels to transparency, so the crest now sits cleanly on white in the header, cover preview and exports. The wide wordmark used in the site header was cropped/trimmed from the supplied screenshot the same way.

---

## Project layout

```
ustc-cover-page/
├── backend/
│   ├── data/            # departments.json, teachers.json, courses.json (seeds)
│   ├── src/server.js    # Express API: auth, covers, admin, broadcasts
│   ├── .env.example     # copy to .env — admin login + JWT secret live here only
│   └── package.json
└── frontend/
    ├── public/          # ustc-logo.png (crest), ustc-wordmark.png, favicon.png
    └── src/
        ├── components/  # Header, Footer, BroadcastBanner, CoverPreview
        ├── pages/       # Landing, Create, Login, Register, Profile, History, Admin
        └── lib/         # api.js, auth.jsx, export.js
```
