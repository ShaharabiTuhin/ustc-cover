// USTC Cover Page — backend API
// Plain Express + a JSON file store (data/db.json). No database server needed.
// Seed data (teachers / courses / departments) lives in data/*.json and is
// copied into db.json on first run so the admin panel can edit it.
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-secret-change-me';
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || '').toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';

const readJson = (name) => JSON.parse(fs.readFileSync(path.join(DATA_DIR, name), 'utf8'));

function loadDb() {
  if (fs.existsSync(DB_FILE)) {
    try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch { /* fall through to reseed */ }
  }
  const seedTeachers = readJson('teachers.json').map((t) => ({ id: crypto.randomUUID(), ...t }));
  const seedCoursesByDept = readJson('courses.json');
  const seedCourses = [];
  for (const [department, list] of Object.entries(seedCoursesByDept)) {
    for (const c of list) seedCourses.push({ id: crypto.randomUUID(), department, code: c.code, title: c.title });
  }
  const db = {
    users: [],
    covers: [],
    requests: [],
    broadcasts: [],
    downloads: 0,
    teachers: seedTeachers,
    courses: seedCourses,
    departments: readJson('departments.json'),
  };
  saveDb(db);
  return db;
}

function saveDb(db) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 1));
}

const db = loadDb();
const persist = () => saveDb(db);
if (!Array.isArray(db.requests)) {
  db.requests = [];
  persist();
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// ---------- helpers ----------
const publicUser = (u) => ({
  id: u.id, name: u.name, email: u.email, role: u.role,
  studentId: u.studentId || '', rollNo: u.rollNo || '', department: u.department || '',
  semester: u.semester || '', section: u.section || '', batch: u.batch || '',
});

function sign(user) {
  return jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
}

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return res.status(401).json({ message: 'Login required' });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    return next();
  } catch {
    return res.status(401).json({ message: 'Session expired, please log in again' });
  }
}

function adminOnly(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ message: 'Admin access only' });
  return next();
}

const clean = (v) => (typeof v === 'string' ? v.trim() : '');

// ---------- health ----------
app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'ustc-cover-page-backend', teachers: db.teachers.length, courses: db.courses.length });
});

// ---------- public data ----------
app.get('/api/departments', (req, res) => res.json(db.departments));

app.get('/api/teachers', (req, res) => {
  const dept = clean(req.query.department);
  const q = clean(req.query.q).toLowerCase();
  let list = db.teachers;
  if (dept) list = list.filter((t) => t.department === dept);
  if (q) list = list.filter((t) => t.name.toLowerCase().includes(q));
  res.json(list);
});

app.get('/api/courses', (req, res) => {
  const dept = clean(req.query.department);
  const q = clean(req.query.q).toLowerCase();
  let list = db.courses;
  if (dept) list = list.filter((c) => c.department === dept);
  if (q) list = list.filter((c) => c.code.toLowerCase().includes(q) || c.title.toLowerCase().includes(q));
  res.json(list);
});

app.get('/api/broadcasts/active', (req, res) => {
  res.json(db.broadcasts.filter((b) => b.isActive));
});

app.get('/api/stats', (req, res) => {
  res.json({
    teachers: db.teachers.length,
    courses: db.courses.length,
    departments: db.departments.length,
    covers: db.covers.length,
    downloads: db.downloads,
    users: db.users.length,
  });
});

// ---------- auth ----------
app.post('/api/auth/register', async (req, res) => {
  const name = clean(req.body.name);
  const email = clean(req.body.email).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (name.length < 2) return res.status(400).json({ message: 'Please enter your full name' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ message: 'Please enter a valid email address' });
  if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
  if (db.users.some((u) => u.email === email)) return res.status(409).json({ message: 'An account with this email already exists' });

  const user = {
    id: crypto.randomUUID(),
    name, email,
    passwordHash: await bcrypt.hash(password, 10),
    role: 'student',
    studentId: clean(req.body.studentId), rollNo: clean(req.body.rollNo),
    department: clean(req.body.department), semester: clean(req.body.semester),
    section: clean(req.body.section), batch: clean(req.body.batch),
    createdAt: new Date().toISOString(),
  };
  db.users.push(user);
  persist();
  return res.status(201).json({ token: sign(user), user: publicUser(user) });
});

app.post('/api/auth/login', async (req, res) => {
  const email = clean(req.body.email).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  // Admin login comes only from backend/.env — never hard-coded.
  if (ADMIN_EMAIL && ADMIN_PASSWORD && email === ADMIN_EMAIL) {
    if (password !== ADMIN_PASSWORD) return res.status(401).json({ message: 'Wrong password' });
    const adminUser = { id: 'admin', name: 'USTC Cover Admin', email: ADMIN_EMAIL, role: 'admin' };
    return res.json({ token: sign(adminUser), user: { ...adminUser, studentId: '', rollNo: '', department: '', semester: '', section: '', batch: '' } });
  }

  const user = db.users.find((u) => u.email === email);
  if (!user) return res.status(401).json({ message: 'No account found with this email' });
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return res.status(401).json({ message: 'Wrong password' });
  return res.json({ token: sign(user), user: publicUser(user) });
});

app.get('/api/auth/me', auth, (req, res) => {
  if (req.user.role === 'admin') {
    return res.json({ id: 'admin', name: 'USTC Cover Admin', email: req.user.email, role: 'admin', studentId: '', rollNo: '', department: '', semester: '', section: '', batch: '' });
  }
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  return res.json(publicUser(user));
});

app.put('/api/auth/profile', auth, (req, res) => {
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(400).json({ message: 'Profile is only available for student accounts' });
  for (const field of ['name', 'studentId', 'rollNo', 'department', 'semester', 'section', 'batch']) {
    if (typeof req.body[field] === 'string') user[field] = req.body[field].trim();
  }
  persist();
  return res.json(publicUser(user));
});

// ---------- covers (saved work) ----------
app.post('/api/covers', auth, (req, res) => {
  const cover = {
    id: crypto.randomUUID(),
    userId: req.user.id,
    type: clean(req.body.type) || 'assignment',
    status: req.body.status === 'draft' ? 'draft' : 'completed',
    data: typeof req.body.data === 'object' && req.body.data ? req.body.data : {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  db.covers.push(cover);
  persist();
  return res.status(201).json(cover);
});

app.get('/api/covers', auth, (req, res) => {
  const mine = db.covers.filter((c) => c.userId === req.user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json(mine);
});

app.delete('/api/covers/:id', auth, (req, res) => {
  const idx = db.covers.findIndex((c) => c.id === req.params.id && c.userId === req.user.id);
  if (idx === -1) return res.status(404).json({ message: 'Cover not found' });
  db.covers.splice(idx, 1);
  persist();
  return res.json({ ok: true });
});

app.post('/api/covers/download', (req, res) => {
  db.downloads += 1;
  persist();
  res.json({ downloads: db.downloads });
});

// ---------- user requests ----------
app.post('/api/requests', auth, (req, res) => {
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(403).json({ message: 'A registered account is required to submit a request' });

  const type = clean(req.body.type);
  const title = clean(req.body.title);
  const details = clean(req.body.details);
  if (!['suggestion', 'update'].includes(type)) return res.status(400).json({ message: 'Choose a suggestion or update request' });
  if (!title) return res.status(400).json({ message: 'A request title is required' });
  if (title.length > 120) return res.status(400).json({ message: 'Request title must be 120 characters or fewer' });
  if (!details) return res.status(400).json({ message: 'Request details are required' });
  if (details.length > 2000) return res.status(400).json({ message: 'Request details must be 2000 characters or fewer' });

  const request = {
    id: crypto.randomUUID(),
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    type,
    title,
    details,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  db.requests.push(request);
  persist();
  return res.status(201).json(request);
});

// ---------- admin ----------
app.get('/api/admin/stats', auth, adminOnly, (req, res) => {
  res.json({
    users: db.users.length,
    covers: db.covers.length,
    downloads: db.downloads,
    teachers: db.teachers.length,
    courses: db.courses.length,
    departments: db.departments.length,
    broadcasts: db.broadcasts.length,
  });
});

app.get('/api/admin/requests', auth, adminOnly, (req, res) => {
  res.json([...db.requests].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
});

app.post('/api/admin/teachers', auth, adminOnly, (req, res) => {
  const name = clean(req.body.name);
  const department = clean(req.body.department);
  if (!name || !department) return res.status(400).json({ message: 'Teacher name and department are required' });
  const teacher = { id: crypto.randomUUID(), name, designation: clean(req.body.designation), department };
  const email = clean(req.body.email);
  if (email) teacher.email = email;
  db.teachers.push(teacher);
  persist();
  return res.status(201).json(teacher);
});

app.put('/api/admin/teachers/:id', auth, adminOnly, (req, res) => {
  const teacher = db.teachers.find((t) => t.id === req.params.id);
  if (!teacher) return res.status(404).json({ message: 'Teacher not found' });
  for (const field of ['name', 'designation', 'department', 'email']) {
    if (typeof req.body[field] === 'string') teacher[field] = req.body[field].trim();
  }
  if (teacher.email === '') delete teacher.email;
  persist();
  return res.json(teacher);
});

app.delete('/api/admin/teachers/:id', auth, adminOnly, (req, res) => {
  const idx = db.teachers.findIndex((t) => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ message: 'Teacher not found' });
  db.teachers.splice(idx, 1);
  persist();
  return res.json({ ok: true });
});

app.post('/api/admin/courses', auth, adminOnly, (req, res) => {
  const code = clean(req.body.code);
  const title = clean(req.body.title);
  const department = clean(req.body.department);
  if (!code || !title || !department) return res.status(400).json({ message: 'Course code, title and department are required' });
  const course = { id: crypto.randomUUID(), code, title, department };
  db.courses.push(course);
  persist();
  return res.status(201).json(course);
});

app.put('/api/admin/courses/:id', auth, adminOnly, (req, res) => {
  const course = db.courses.find((c) => c.id === req.params.id);
  if (!course) return res.status(404).json({ message: 'Course not found' });
  for (const field of ['code', 'title', 'department']) {
    if (typeof req.body[field] === 'string') course[field] = req.body[field].trim();
  }
  persist();
  return res.json(course);
});

app.delete('/api/admin/courses/:id', auth, adminOnly, (req, res) => {
  const idx = db.courses.findIndex((c) => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ message: 'Course not found' });
  db.courses.splice(idx, 1);
  persist();
  return res.json({ ok: true });
});

app.post('/api/admin/departments', auth, adminOnly, (req, res) => {
  const code = clean(req.body.code);
  const name = clean(req.body.name);
  if (!code || !name) return res.status(400).json({ message: 'Department code and name are required' });
  if (db.departments.some((d) => d.code === code)) return res.status(409).json({ message: 'Department code already exists' });
  const dept = { code, name, short: clean(req.body.short) || `Dept. of ${code}` };
  db.departments.push(dept);
  persist();
  return res.status(201).json(dept);
});

app.get('/api/admin/broadcasts', auth, adminOnly, (req, res) => res.json(db.broadcasts));

app.post('/api/admin/broadcasts', auth, adminOnly, (req, res) => {
  const title = clean(req.body.title);
  const message = clean(req.body.message);
  if (!title || !message) return res.status(400).json({ message: 'Broadcast title and message are required' });
  const broadcast = {
    id: crypto.randomUUID(), title, message,
    type: ['info', 'warning', 'success'].includes(req.body.type) ? req.body.type : 'info',
    isActive: req.body.isActive !== false,
    createdAt: new Date().toISOString(),
  };
  db.broadcasts.push(broadcast);
  persist();
  return res.status(201).json(broadcast);
});

app.put('/api/admin/broadcasts/:id', auth, adminOnly, (req, res) => {
  const broadcast = db.broadcasts.find((b) => b.id === req.params.id);
  if (!broadcast) return res.status(404).json({ message: 'Broadcast not found' });
  if (typeof req.body.title === 'string') broadcast.title = req.body.title.trim();
  if (typeof req.body.message === 'string') broadcast.message = req.body.message.trim();
  if (typeof req.body.isActive === 'boolean') broadcast.isActive = req.body.isActive;
  persist();
  return res.json(broadcast);
});

app.delete('/api/admin/broadcasts/:id', auth, adminOnly, (req, res) => {
  const idx = db.broadcasts.findIndex((b) => b.id === req.params.id);
  if (idx === -1) return res.status(404).json({ message: 'Broadcast not found' });
  db.broadcasts.splice(idx, 1);
  persist();
  return res.json({ ok: true });
});

app.get('/api/admin/users', auth, adminOnly, (req, res) => {
  res.json(db.users.map(publicUser));
});

app.put('/api/admin/users/:id/role', auth, adminOnly, (req, res) => {
  const user = db.users.find((u) => u.id === req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  if (!['student', 'admin'].includes(req.body.role)) return res.status(400).json({ message: 'Role must be student or admin' });
  user.role = req.body.role;
  persist();
  return res.json(publicUser(user));
});

app.use((req, res) => res.status(404).json({ message: 'Not found' }));

app.listen(PORT, () => {
  console.log(`USTC Cover Page backend running at http://localhost:${PORT}`);
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.log('Note: ADMIN_EMAIL / ADMIN_PASSWORD are not set in backend/.env — admin login is disabled until you set them.');
  }
});
