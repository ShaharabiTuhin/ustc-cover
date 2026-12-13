import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import CoverPreview from '../components/CoverPreview';
import localDepartments from '../data/departments.json';
import localTeachers from '../data/teachers.json';
import localCourses from '../data/courses.json';
import { apiGet, apiPost } from '../lib/api';
import { useAuth } from '../lib/auth';
import { downloadCoverJPG, downloadCoverPDF, downloadMergedPDF } from '../lib/export';

// Scales the fixed-width A4 sheet (210mm ≈ 794px) down to fit its column at
// ANY screen size — phone, tablet or desktop — and reserves exactly the
// scaled height, so the preview never causes sideways scrolling. The zoom
// control multiplies the fit scale; when the zoomed sheet is wider than the
// column the wrapper scrolls sideways. Export is unaffected: it clones the
// sheet itself at natural A4 size (see lib/export.js).
function ScaledSheet({ sheetRef, zoom = 1, children }) {
  const wrapRef = useRef(null);
  const [fitScale, setFitScale] = useState(1);
  const [wrapWidth, setWrapWidth] = useState(0);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const update = () => {
      setFitScale(Math.min(1, el.clientWidth / 794));
      setWrapWidth(el.clientWidth);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const scale = fitScale * zoom;
  const width = 794 * scale;
  return (
    <div ref={wrapRef} style={{ overflowX: 'auto', overflowY: 'hidden' }}>
      <div
        style={{
          width,
          height: 1123 * scale,
          // Centre only while it fits — auto margins on an over-wide box
          // would clip the left edge where scrolling cannot reach it.
          margin: width <= wrapWidth ? '0 auto' : '0',
          overflow: 'hidden',
        }}
      >
        <div ref={sheetRef} style={{ width: 794, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
          {children}
        </div>
      </div>
    </div>
  );
}

const TYPES = [
  { key: 'assignment', label: 'Assignment Cover' },
  { key: 'lab-report', label: 'Lab Report Cover' },
  { key: 'lab-index', label: 'Lab Index' },
  { key: 'group-project', label: 'Group Project Cover' },
  { key: 'proposal', label: 'Proposal Cover' },
];

// Term options are generated around the current year, so the form keeps
// working in any future year without a code change.
const TERM_SEMESTERS = Array.from({ length: 8 }, (_, i) => new Date().getFullYear() - 2 + i).flatMap((y) => [
  `Spring ${y}`,
  `Fall ${y}`,
]);
const YEAR_SEMESTERS = [
  '1st Year 1st Semester', '1st Year 2nd Semester', '2nd Year 1st Semester', '2nd Year 2nd Semester',
  '3rd Year 1st Semester', '3rd Year 2nd Semester', '4th Year 1st Semester', '4th Year 2nd Semester',
];

// Trimester programmes run to a 12th semester, so plain ordinals are offered
// alongside the term and year–semester styles above.
const SEMESTER_ORDINALS = [
  '1st Semester', '2nd Semester', '3rd Semester', '4th Semester',
  '5th Semester', '6th Semester', '7th Semester', '8th Semester',
  '9th Semester', '10th Semester', '11th Semester', '12th Semester',
];

const PROPOSAL_HEADINGS = [
  'Project Proposal',
  'Thesis Proposal',
  'Research Proposal',
  'Final Year Project Proposal',
];

// Fields that may travel in a "Share with class" link — shared course /
// teacher details only, never the student's own name, contact or members.
const SHARE_KEYS = [
  'type', 'department', 'courseCode', 'courseTitle', 'teacherName',
  'teacherDesignation', 'title', 'number', 'heading', 'proposalTitle',
  'submissionDate',
];

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const blank = {
  type: 'assignment', design: 'premium',
  department: 'CSE', semester: 'Spring 2026',
  courseCode: '', courseTitle: '',
  teacherName: '', teacherDesignation: '',
  title: '', number: '', topic: '',
  submissionDate: today(),
  studentName: '', contactNo: '', rollNo: '', section: '', batch: '',
  experiments: [{ no: '01', name: '', date: today(), page: '' }],
  members: [{ name: '', contact: '', roll: '' }],
  heading: 'Project Proposal', proposalTitle: '',
  team: [{ name: '', id: '' }],
};

function SuggestInput({ label, value, onChange, onPick, items, getLabel, placeholder }) {
  const [open, setOpen] = useState(false);
  const matches = useMemo(() => {
    const words = (value || '').toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return items.slice(0, 8);
    return items
      .filter((it) => {
        const label = getLabel(it).toLowerCase();
        return words.every((w) => label.includes(w));
      })
      .slice(0, 8);
  }, [value, items, getLabel]);

  return (
    <div className="relative">
      <label className="mb-1 block text-xs font-semibold tracking-wide text-slate-600 uppercase">{label}</label>
      <input
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-ustc-green focus:ring-2 focus:ring-ustc-green/25"
        value={value}
        placeholder={placeholder}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {open && (matches.length > 0 || (value || '').trim()) && (
        <ul className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-slate-200 bg-white shadow-xl">
          {matches.map((it, i) => (
            <li key={i}>
              <button
                type="button"
                className="w-full px-3 py-2 text-left text-sm hover:bg-emerald-50"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onPick(it);
                  setOpen(false);
                }}
              >
                {getLabel(it)}
              </button>
            </li>
          ))}
          {matches.length === 0 && (
            <li className="px-3 py-2 text-sm text-slate-400" aria-disabled="true">
              No matches found
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

const inputCls = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-ustc-green focus:ring-2 focus:ring-ustc-green/25';
const labelCls = 'mb-1 block text-xs font-semibold tracking-wide text-slate-600 uppercase';

export default function Create() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const location = useLocation();
  // Bundled seed data is the starting state so the form (department names,
  // suggestions) works even on a frontend-only deploy with no backend.
  const [departments, setDepartments] = useState(localDepartments);
  // Start from the bundled lists for the default department so suggestions
  // work instantly (even on mobile with a slow/cold backend); the API
  // refresh below replaces them with live data when it responds.
  const [teachers, setTeachers] = useState(() => localTeachers.filter((t) => t.department === blank.department));
  const [courses, setCourses] = useState(() => localCourses[blank.department] || []);
  const [data, setData] = useState(() => {
    const fromHistory = location.state?.coverData;
    if (fromHistory) return { ...blank, ...fromHistory };
    const t = params.get('type');
    const base = { ...blank, type: TYPES.some((x) => x.key === t) ? t : 'assignment' };
    // "Share with class" link params: only the whitelisted shared fields are
    // read, unknown keys are ignored, and the type was validated above.
    const shared = {};
    for (const k of SHARE_KEYS) {
      if (k === 'type') continue;
      const v = params.get(k);
      if (v) shared[k] = v;
    }
    // A department code that does not exist would leave the select blank.
    if (shared.department && !localDepartments.some((d) => d.code === shared.department)) {
      delete shared.department;
    }
    // Restore the guest draft saved on this device (survives a reload or a
    // render crash). A footer deep link (?type=...) still wins on the type,
    // and explicit class-link fields win over the saved draft.
    try {
      const saved = JSON.parse(localStorage.getItem('ustc-cover-draft') || 'null');
      if (saved && typeof saved === 'object') return { ...base, ...saved, type: base.type, ...shared };
    } catch {}
    return { ...base, ...shared };
  });
  // Autosave the guest draft so a crash or accidental reload loses nothing.
  useEffect(() => {
    const id = setTimeout(() => {
      try { localStorage.setItem('ustc-cover-draft', JSON.stringify(data)); } catch {}
    }, 500);
    return () => clearTimeout(id);
  }, [data]);
  // Footer deep links (e.g. /create?type=lab-index) must switch the cover
  // type even when the Create page is already open (no remount happens).
  useEffect(() => {
    const t = params.get('type');
    if (t && TYPES.some((x) => x.key === t)) {
      setData((d) => (d.type === t ? d : { ...d, type: t }));
    }
  }, [params]);

  const [busy, setBusy] = useState('');
  const [note, setNote] = useState('');
  const [teacherHelpOpen, setTeacherHelpOpen] = useState(false);
  const [teacherSearchName, setTeacherSearchName] = useState('');
  const [teacherHelpBusy, setTeacherHelpBusy] = useState('');
  const [teacherHelpNote, setTeacherHelpNote] = useState(null);
  const [attach, setAttach] = useState(null);
  const [showWatermark, setShowWatermark] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [toast, setToast] = useState('');
  const toastTimer = useRef(null);
  const fileRef = useRef(null);
  const sheetRef = useRef(null);

  const showToast = (msg) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 3000);
  };

  const set = (k, v) => setData((d) => ({ ...d, [k]: v }));

  useEffect(() => {
    // API is the primary source; keep the bundled copy if it fails or is empty.
    apiGet('/api/departments')
      .then((list) => {
        if (Array.isArray(list) && list.length) setDepartments(list);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user && !location.state?.coverData) {
      setData((d) => ({
        ...d,
        studentName: d.studentName || user.name || '',
        contactNo: d.contactNo || user.contactNo || '',
        rollNo: d.rollNo || user.rollNo || '',
        department: user.department || d.department,
        semester: user.semester || d.semester,
        section: d.section || user.section || '',
        batch: d.batch || user.batch || '',
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const refreshTeachers = (deptCode = data.department) => {
    const fallbackTeachers = localTeachers.filter((t) => t.department === deptCode);
    return apiGet(`/api/teachers?department=${encodeURIComponent(deptCode)}`)
      .then((list) => setTeachers(Array.isArray(list) && list.length ? list : fallbackTeachers))
      .catch(() => setTeachers(fallbackTeachers));
  };

  useEffect(() => {
    // Show the bundled lists for the newly selected department right away,
    // then refresh from the API (which may have admin/AI-added entries).
    setTeachers(localTeachers.filter((t) => t.department === data.department));
    const fallbackCourses = localCourses[data.department] || [];
    setCourses(fallbackCourses);
    refreshTeachers(data.department);
    apiGet(`/api/courses?department=${encodeURIComponent(data.department)}`)
      .then((list) => setCourses(Array.isArray(list) && list.length ? list : fallbackCourses))
      .catch(() => setCourses(fallbackCourses));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.department]);

  const dept = departments.find((d) => d.code === data.department);
  const deptName = dept?.name || '';
  const deptShort = dept?.short || '';

  const aiFindTeacher = async () => {
    const name = teacherSearchName.trim();
    if (!name) {
      setTeacherHelpNote({ text: 'Please type the teacher name first.', error: true });
      return;
    }
    setTeacherHelpBusy('ai');
    setTeacherHelpNote(null);
    try {
      const res = await apiPost('/api/ai/find-teacher', { name, department: data.department });
      if ((res.status === 'added' || res.status === 'exists') && res.teacher) {
        await refreshTeachers();
        set('teacherName', res.teacher.name || name);
        set('teacherDesignation', res.teacher.designation || '');
        setTeacherHelpOpen(false);
        setTeacherHelpNote({
          text: res.status === 'added'
            ? `Teacher found on the official website and added: ${res.teacher.name}.`
            : `This teacher is already in the list: ${res.teacher.name}.`,
          error: false,
        });
      } else {
        setTeacherHelpNote({ text: res.message || 'AI search finished.', error: res.status === 'not-found' });
      }
    } catch (e) {
      setTeacherHelpNote({ text: e.message, error: true });
    } finally {
      setTeacherHelpBusy('');
    }
  };

  const manualTeacherRequest = async () => {
    const name = teacherSearchName.trim();
    if (!name) {
      setTeacherHelpNote({ text: 'Please type the teacher name first.', error: true });
      return;
    }
    if (!user) {
      setTeacherHelpNote({ text: 'Please sign in to send a manual request.', error: true, showLogin: true });
      return;
    }
    setTeacherHelpBusy('manual');
    setTeacherHelpNote(null);
    try {
      await apiPost('/api/requests', {
        type: 'teacher-add',
        title: `Add teacher: ${name} (${data.department})`,
        details: `Please verify and add this teacher. Department: ${data.department}. Name: ${name}.`,
      });
      setTeacherHelpNote({ text: 'Request sent — admin will verify and add.', error: false });
    } catch (e) {
      setTeacherHelpNote({ text: e.message, error: true });
    } finally {
      setTeacherHelpBusy('');
    }
  };

  const filename = () =>
    `USTC_Cover_${(data.courseCode || data.type).replace(/\s+/g, '')}_${(data.studentName || 'student').trim().replace(/\s+/g, '')}.pdf`;

  const countDownload = () => apiPost('/api/covers/download').catch(() => {});

  const runExport = async (kind) => {
    const el = sheetRef.current?.querySelector('#cover-sheet');
    if (!el) return;
    setBusy(kind);
    setNote('');
    try {
      if (kind === 'pdf') await downloadCoverPDF(el, filename());
      else if (kind === 'jpg') await downloadCoverJPG(el, filename().replace(/\.pdf$/, '.jpg'));
      else if (kind === 'merge') {
        const file = fileRef.current?.files?.[0];
        await downloadMergedPDF(el, filename().replace(/\.pdf$/, '_with_assignment.pdf'), file);
        // The uploaded file is never stored anywhere — clear it after use.
        if (fileRef.current) fileRef.current.value = '';
        setAttach(null);
      }
      countDownload();
      try { localStorage.removeItem('ustc-cover-draft'); } catch {}
      setNote('Download started. Check your downloads folder.');
    } catch (e) {
      setNote(e.message || 'Export failed. Please try again.');
    } finally {
      setBusy('');
    }
  };

  const save = async (status) => {
    setBusy(status);
    try {
      await apiPost('/api/covers', { type: data.type, status, data });
      setNote(status === 'draft' ? 'Draft saved to your account.' : 'Cover saved to your history.');
    } catch (e) {
      setNote(e.message);
    } finally {
      setBusy('');
    }
  };

  const setExperiment = (i, k, v) =>
    setData((d) => ({ ...d, experiments: d.experiments.map((ex, j) => (j === i ? { ...ex, [k]: v } : ex)) }));
  const setMember = (i, k, v) =>
    setData((d) => ({ ...d, members: d.members.map((m, j) => (j === i ? { ...m, [k]: v } : m)) }));
  const setTeamMember = (i, k, v) =>
    setData((d) => ({ ...d, team: d.team.map((m, j) => (j === i ? { ...m, [k]: v } : m)) }));

  // Realistic CSE sample values (course and teacher from the bundled lists)
  // so students can see a finished cover before typing their own details.
  // The current type, design and semester are kept.
  const fillSample = () => {
    const t = today();
    const common = {
      department: 'CSE',
      courseCode: 'CSE 113',
      courseTitle: 'Structured Programming Language',
      teacherName: 'Most Tahamina Khatoon',
      teacherDesignation: 'Assistant Professor',
      submissionDate: t,
      studentName: 'Md. Ariful Islam',
      contactNo: '01812345678',
      rollNo: '26',
      section: 'A',
      batch: '25th',
    };
    const byType = {
      assignment: { number: '01', title: 'Loops and Arrays in C', topic: 'Control structures' },
      'lab-report': { number: '04', title: 'Control Structures in C', topic: '' },
      'lab-index': {
        title: 'Structured Programming Language Lab',
        experiments: [
          { no: '01', name: 'Introduction to the C programming environment', date: t, page: '01' },
          { no: '02', name: 'Variables, data types and operators', date: t, page: '03' },
          { no: '03', name: 'Conditional statements (if-else, switch)', date: t, page: '05' },
          { no: '04', name: 'Loops (for, while, do-while)', date: t, page: '08' },
          { no: '05', name: 'Arrays and strings', date: t, page: '11' },
        ],
      },
      'group-project': {
        title: 'Smart Attendance System using QR Code',
        members: [
          { name: 'Nusrat Jahan', contact: '01823456789', roll: '27' },
          { name: 'Tanvir Ahmed', contact: '01934567890', roll: '31' },
          { name: 'Farhana Rahman', contact: '01645678901', roll: '35' },
          { name: 'Rakibul Hasan', contact: '01756789012', roll: '40' },
        ],
      },
      proposal: {
        heading: 'Project Proposal',
        proposalTitle: 'AI-Based Smart Attendance System for USTC Classrooms',
        team: [
          { name: 'Md. Ariful Islam', id: '231026' },
          { name: 'Nusrat Jahan', id: '231027' },
          { name: 'Tanvir Ahmed', id: '231031' },
        ],
      },
    };
    setData((d) => ({ ...d, ...common, ...(byType[d.type] || {}) }));
    showToast('Sample data filled — replace it with your own details.');
  };

  const clearForm = () => {
    setData((d) => ({
      ...blank,
      type: d.type,
      department: d.department,
      design: d.design,
      submissionDate: today(),
      experiments: [{ no: '01', name: '', date: today(), page: '' }],
      members: [{ name: '', contact: '', roll: '' }],
      team: [{ name: '', id: '' }],
    }));
    showToast('Form cleared');
  };

  // Copies a link carrying only the shared course/teacher fields, so a whole
  // class can open it and each student fills in just their own details.
  const shareWithClass = async () => {
    const qs = new URLSearchParams();
    for (const k of SHARE_KEYS) {
      const v = data[k];
      if (v && String(v).trim()) qs.set(k, v);
    }
    const url = `${window.location.origin}/create?${qs.toString()}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch {}
      ta.remove();
    }
    showToast('Class link copied — classmates only fill in their own details.');
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-ustc-navy">Create your cover page</h1>
          <p className="mt-1 text-sm text-slate-600">
            {user ? `Signed in as ${user.name}. Your profile details are filled in for you.` : 'Guest mode — everything works. Sign in only if you want to save covers and history.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold tracking-wide text-slate-600 uppercase">Logo watermark</span>
            <div className="flex rounded-lg border border-slate-300 bg-white p-1">
              {[
                { v: true, label: 'On' },
                { v: false, label: 'Off' },
              ].map((o) => (
                <button
                  key={o.label}
                  onClick={() => setShowWatermark(o.v)}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium ${showWatermark === o.v ? 'bg-ustc-navy text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex rounded-lg border border-slate-300 bg-white p-1">
            {['premium', 'classic'].map((d) => (
              <button
                key={d}
                onClick={() => set('design', d)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium capitalize ${data.design === d ? 'bg-ustc-navy text-white' : 'text-slate-600 hover:bg-slate-100'}`}
              >
                {d === 'premium' ? 'Premium (sample)' : 'Classic'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
        <svg className="mt-0.5 h-5 w-5 shrink-0 text-ustc-deep" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
        <p>
          <strong>Concerned about your data?</strong> You don&apos;t need an account — you can use this site
          completely anonymously, without logging in. Nothing you type is stored anywhere unless you sign in
          and choose to save it, and your assignment PDF is merged right here in your browser — it is never uploaded.
        </p>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        {TYPES.map((t) => (
          <button
            key={t.key}
            onClick={() => set('type', t.key)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              data.type === t.key ? 'bg-ustc-green text-white shadow' : 'border border-slate-300 bg-white text-slate-700 hover:border-ustc-green hover:text-ustc-deep'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-[400px_1fr]">
        {/* ---------- form ---------- */}
        <section className="h-fit min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex gap-2">
            <button
              type="button"
              onClick={fillSample}
              className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-ustc-deep transition hover:bg-emerald-100"
            >
              Fill sample data
            </button>
            <button
              type="button"
              onClick={clearForm}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-600 transition hover:border-red-300 hover:text-red-600"
            >
              Clear form
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className={labelCls}>Department</label>
              <select className={inputCls} value={data.department} onChange={(e) => set('department', e.target.value)}>
                {departments.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            {data.type !== 'proposal' && (
              <div className="col-span-2">
                <label className={labelCls}>Semester</label>
                <select className={inputCls} value={data.semester} onChange={(e) => set('semester', e.target.value)}>
                  <optgroup label="Term">
                    {TERM_SEMESTERS.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Year – Semester">
                    {YEAR_SEMESTERS.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Semester">
                    {SEMESTER_ORDINALS.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </optgroup>
                </select>
              </div>
            )}

            <SuggestInput
              label="Course code"
              value={data.courseCode}
              items={courses}
              getLabel={(c) => `${c.code} — ${c.title}`}
              placeholder={courses.length ? 'e.g. CSE 116' : 'Type the course code'}
              onChange={(v) => set('courseCode', v)}
              onPick={(c) => {
                set('courseCode', c.code);
                set('courseTitle', c.title);
              }}
            />
            <div>
              <label className={labelCls}>Course title</label>
              <input className={inputCls} value={data.courseTitle} onChange={(e) => set('courseTitle', e.target.value)} placeholder="Computer Programming" />
            </div>

            <div className="col-span-2">
              <SuggestInput
                label="Submitted to (teacher)"
                value={data.teacherName}
                items={teachers}
                getLabel={(t) => (t.designation ? `${t.name} — ${t.designation}` : t.name)}
                placeholder={teachers.length ? 'Start typing a teacher name' : 'No published list for this department — type the name'}
                onChange={(v) => set('teacherName', v)}
                onPick={(t) => {
                  set('teacherName', t.name);
                  set('teacherDesignation', t.designation || '');
                }}
              />
              <button
                type="button"
                className="mt-1.5 text-xs font-semibold text-ustc-deep underline decoration-dotted underline-offset-2 hover:text-ustc-green"
                onClick={() => {
                  if (!teacherHelpOpen) setTeacherSearchName(data.teacherName || '');
                  setTeacherHelpOpen((v) => !v);
                }}
              >
                Teacher not listed?
              </button>
              {teacherHelpOpen && (
                <div className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                  <label className={labelCls}>Teacher name</label>
                  <input
                    className={inputCls}
                    value={teacherSearchName}
                    onChange={(e) => setTeacherSearchName(e.target.value)}
                    placeholder="Full name of the teacher"
                  />
                  <p className="mt-2 text-xs text-slate-600">
                    Department: <span className="font-semibold text-slate-800">{deptName || data.department} ({data.department})</span>
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={!!teacherHelpBusy}
                      onClick={aiFindTeacher}
                      className="rounded-lg bg-ustc-green px-3 py-2 text-xs font-bold text-white transition hover:bg-ustc-deep disabled:opacity-50"
                    >
                      {teacherHelpBusy === 'ai' ? 'Searching…' : 'AI search & add'}
                    </button>
                    <button
                      type="button"
                      disabled={!!teacherHelpBusy}
                      onClick={manualTeacherRequest}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                    >
                      {teacherHelpBusy === 'manual' ? 'Sending…' : 'Request manually'}
                    </button>
                  </div>
                </div>
              )}
              {teacherHelpNote && (
                <p className={`mt-2 rounded-lg px-3 py-2 text-xs font-medium ${teacherHelpNote.error ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-ustc-deep'}`}>
                  {teacherHelpNote.text}{' '}
                  {teacherHelpNote.showLogin && (
                    <Link to="/login" className="font-bold underline">
                      Sign in
                    </Link>
                  )}
                </p>
              )}
            </div>
            <div className="col-span-2">
              <label className={labelCls}>Teacher designation</label>
              <input className={inputCls} value={data.teacherDesignation} onChange={(e) => set('teacherDesignation', e.target.value)} placeholder="Assistant Professor" />
            </div>

            {(data.type === 'lab-report' || data.type === 'assignment') && (
              <>
                <div>
                  <label className={labelCls}>{data.type === 'lab-report' ? 'Experiment / report no' : 'Assignment no'}</label>
                  <input className={inputCls} value={data.number} onChange={(e) => set('number', e.target.value)} placeholder="04" />
                </div>
                <div>
                  <label className={labelCls}>{data.type === 'lab-report' ? 'Experiment name' : 'Assignment title'}</label>
                  <input className={inputCls} value={data.title} onChange={(e) => set('title', e.target.value)} placeholder={data.type === 'lab-report' ? 'Control Structures in C' : ''} />
                </div>
              </>
            )}
            {data.type === 'group-project' && (
              <div className="col-span-2">
                <label className={labelCls}>Project title</label>
                <input className={inputCls} value={data.title} onChange={(e) => set('title', e.target.value)} />
              </div>
            )}
            {data.type === 'lab-index' && (
              <div className="col-span-2">
                <label className={labelCls}>Topic (optional)</label>
                <input className={inputCls} value={data.title} onChange={(e) => set('title', e.target.value)} />
              </div>
            )}
            {(data.type === 'assignment' || data.type === 'lab-report') && (
              <div className="col-span-2">
                <label className={labelCls}>Topic (optional)</label>
                <input className={inputCls} value={data.topic} onChange={(e) => set('topic', e.target.value)} />
              </div>
            )}
            {data.type === 'proposal' && (
              <>
                <div className="col-span-2">
                  <label className={labelCls}>Document heading</label>
                  <input className={inputCls} value={data.heading} onChange={(e) => set('heading', e.target.value)} placeholder="Project Proposal" />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {PROPOSAL_HEADINGS.map((h) => (
                      <button
                        key={h}
                        type="button"
                        onClick={() => set('heading', h)}
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                          data.heading === h
                            ? 'bg-ustc-green text-white'
                            : 'border border-slate-300 bg-white text-slate-600 hover:border-ustc-green hover:text-ustc-deep'
                        }`}
                      >
                        {h}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="col-span-2">
                  <label className={labelCls}>Proposal title</label>
                  <input className={inputCls} value={data.proposalTitle} onChange={(e) => set('proposalTitle', e.target.value)} placeholder="Title of your proposed project" />
                </div>
              </>
            )}

            {data.type !== 'proposal' && (
              <>
                <div className="col-span-2 border-t border-dashed border-slate-200 pt-3">
                  <p className="text-xs font-bold tracking-wide text-ustc-deep uppercase">Submitted by</p>
                </div>
                <div className="col-span-2">
                  <label className={labelCls}>Your name</label>
                  <input className={inputCls} value={data.studentName} onChange={(e) => set('studentName', e.target.value)} />
                </div>
                <div>
                  <label className={labelCls}>Contact No</label>
                  <input className={inputCls} value={data.contactNo} onChange={(e) => set('contactNo', e.target.value)} placeholder="01XXXXXXXXX" inputMode="tel" />
                </div>
                <div>
                  <label className={labelCls}>Roll No</label>
                  <input className={inputCls} value={data.rollNo} onChange={(e) => set('rollNo', e.target.value)} placeholder="26" />
                </div>
                <div>
                  <label className={labelCls}>Section</label>
                  <input className={inputCls} value={data.section} onChange={(e) => set('section', e.target.value)} placeholder="A" />
                </div>
                <div>
                  <label className={labelCls}>Batch</label>
                  <input className={inputCls} value={data.batch} onChange={(e) => set('batch', e.target.value)} placeholder="e.g. 25th" />
                </div>
              </>
            )}
            <div className="col-span-2">
              <label className={labelCls}>Date of submission</label>
              <input type="date" className={inputCls} value={data.submissionDate} onChange={(e) => set('submissionDate', e.target.value)} />
            </div>
          </div>

          {data.type === 'lab-index' && (
            <div className="mt-4 border-t border-dashed border-slate-200 pt-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-bold tracking-wide text-ustc-deep uppercase">Experiments</p>
                <button
                  className="rounded-md bg-emerald-50 px-2 py-1 text-xs font-semibold text-ustc-deep hover:bg-emerald-100"
                  onClick={() =>
                    setData((d) => ({
                      ...d,
                      experiments: [...d.experiments, { no: String(d.experiments.length + 1).padStart(2, '0'), name: '', date: today(), page: '' }],
                    }))
                  }
                >
                  + Add row
                </button>
              </div>
              {data.experiments.map((ex, i) => (
                <div key={i} className="mb-2 grid grid-cols-[38px_minmax(0,1fr)_104px_38px_22px] gap-1">
                  <input className={inputCls} value={ex.no} onChange={(e) => setExperiment(i, 'no', e.target.value)} placeholder="No" />
                  <input className={inputCls} value={ex.name} onChange={(e) => setExperiment(i, 'name', e.target.value)} placeholder="Experiment name" />
                  <input type="date" className={inputCls} value={ex.date} onChange={(e) => setExperiment(i, 'date', e.target.value)} />
                  <input className={inputCls} value={ex.page} onChange={(e) => setExperiment(i, 'page', e.target.value)} placeholder="Pg" />
                  <button className="text-slate-400 hover:text-red-500" onClick={() => setData((d) => ({ ...d, experiments: d.experiments.filter((_, j) => j !== i) }))}>
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}

          {data.type === 'group-project' && (
            <div className="mt-4 border-t border-dashed border-slate-200 pt-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-bold tracking-wide text-ustc-deep uppercase">Other group members</p>
                <button
                  className="rounded-md bg-emerald-50 px-2 py-1 text-xs font-semibold text-ustc-deep hover:bg-emerald-100"
                  onClick={() => setData((d) => ({ ...d, members: [...d.members, { name: '', contact: '', roll: '' }] }))}
                >
                  + Add member
                </button>
              </div>
              {data.members.map((m, i) => (
                <div key={i} className="mb-2 grid grid-cols-[minmax(0,1fr)_96px_52px_22px] gap-1">
                  <input className={inputCls} value={m.name} onChange={(e) => setMember(i, 'name', e.target.value)} placeholder="Member name" />
                  <input className={inputCls} value={m.contact} onChange={(e) => setMember(i, 'contact', e.target.value)} placeholder="Contact" inputMode="tel" />
                  <input className={inputCls} value={m.roll} onChange={(e) => setMember(i, 'roll', e.target.value)} placeholder="Roll" />
                  <button className="text-slate-400 hover:text-red-500" onClick={() => setData((d) => ({ ...d, members: d.members.filter((_, j) => j !== i) }))}>
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}

          {data.type === 'proposal' && (
            <div className="mt-4 border-t border-dashed border-slate-200 pt-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-bold tracking-wide text-ustc-deep uppercase">
                  Team members ({data.team.length}/6)
                </p>
                <button
                  disabled={data.team.length >= 6}
                  className="rounded-md bg-emerald-50 px-2 py-1 text-xs font-semibold text-ustc-deep hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-40"
                  onClick={() => setData((d) => ({ ...d, team: [...d.team, { name: '', id: '' }] }))}
                >
                  + Add member
                </button>
              </div>
              {data.team.map((m, i) => (
                <div key={i} className="mb-2 grid grid-cols-[minmax(0,1fr)_110px_22px] gap-1">
                  <input className={inputCls} value={m.name} onChange={(e) => setTeamMember(i, 'name', e.target.value)} placeholder="Member name" />
                  <input className={inputCls} value={m.id} onChange={(e) => setTeamMember(i, 'id', e.target.value)} placeholder="Student ID" />
                  <button className="text-slate-400 hover:text-red-500" onClick={() => setData((d) => ({ ...d, team: d.team.filter((_, j) => j !== i) }))}>
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="mt-5 space-y-2 border-t border-slate-100 pt-4">
            <div className="grid grid-cols-2 gap-2">
              <button disabled={!!busy} onClick={() => runExport('pdf')} className="rounded-lg bg-ustc-green px-4 py-2.5 text-sm font-bold text-white transition hover:bg-ustc-deep disabled:opacity-50">
                {busy === 'pdf' ? 'Preparing…' : 'Download PDF'}
              </button>
              <button disabled={!!busy} onClick={() => runExport('jpg')} className="rounded-lg bg-ustc-navy px-4 py-2.5 text-sm font-bold text-white transition hover:bg-ustc-navy-2 disabled:opacity-50">
                {busy === 'jpg' ? 'Preparing…' : 'Download JPG'}
              </button>
            </div>
            {data.type !== 'lab-index' && (
              <button
                type="button"
                onClick={shareWithClass}
                className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-ustc-navy/70 px-4 py-2 text-sm font-bold text-ustc-navy transition hover:bg-ustc-navy hover:text-white"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                </svg>
                Share with class
              </button>
            )}
            <div className="rounded-lg bg-ustc-cream p-3">
              <input
                ref={fileRef}
                id="assignment-pdf-input"
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  setAttach(f ? { name: f.name, size: f.size } : null);
                }}
              />
              <div className="flex items-stretch gap-2">
                <label
                  htmlFor="assignment-pdf-input"
                  onClick={(e) => {
                    e.preventDefault();
                    fileRef.current?.click();
                  }}
                  className="flex flex-1 cursor-pointer items-center gap-3 rounded-lg border-2 border-dashed border-ustc-deep/50 bg-white px-3 py-2.5 transition hover:border-ustc-deep hover:bg-emerald-50"
                >
                  <svg className="h-6 w-6 shrink-0 text-ustc-deep" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <path d="M17 8l-5-5-5 5" />
                    <path d="M12 3v12" />
                  </svg>
                  {attach ? (
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold text-ustc-deep">{attach.name}</span>
                      <span className="block text-xs text-slate-500">
                        {(attach.size / (1024 * 1024)).toFixed(2)} MB · tap to change the file
                      </span>
                    </span>
                  ) : (
                    <span>
                      <span className="block text-sm font-bold text-ustc-deep">Tap to attach your assignment PDF</span>
                      <span className="block text-xs text-slate-500">Optional · PDF only · max 20 MB</span>
                    </span>
                  )}
                </label>
                {attach && (
                  <button
                    type="button"
                    aria-label="Remove the attached PDF"
                    onClick={() => {
                      setAttach(null);
                      if (fileRef.current) fileRef.current.value = '';
                    }}
                    className="shrink-0 rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-500 transition hover:border-red-300 hover:text-red-500"
                  >
                    ✕
                  </button>
                )}
              </div>
              <button disabled={!!busy} onClick={() => runExport('merge')} className="mt-2 w-full rounded-lg border-2 border-ustc-deep px-4 py-2 text-sm font-bold text-ustc-deep transition hover:bg-ustc-deep hover:text-white disabled:opacity-50">
                {busy === 'merge' ? 'Merging…' : 'Download Cover + Assignment PDF'}
              </button>
            </div>
            {user ? (
              <div className="grid grid-cols-2 gap-2">
                <button disabled={!!busy} onClick={() => save('completed')} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                  Save cover
                </button>
                <button disabled={!!busy} onClick={() => save('draft')} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                  Save draft
                </button>
              </div>
            ) : (
              <p className="text-center text-xs text-slate-500">
                <Link to="/register" className="font-semibold text-ustc-deep underline">
                  Create a free account
                </Link>{' '}
                to save covers, drafts and history.
              </p>
            )}
            {note && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-center text-xs font-medium text-ustc-deep">{note}</p>}
          </div>
        </section>

        {/* ---------- preview ---------- */}
        <section className="min-w-0">
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="text-xs font-bold tracking-widest text-slate-500 uppercase">Live A4 preview</p>
            <div className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white p-1">
              <button
                type="button"
                aria-label="Zoom out"
                disabled={zoom <= 0.6}
                onClick={() => setZoom((z) => Math.max(0.6, Math.round((z - 0.1) * 10) / 10))}
                className="flex h-7 w-7 items-center justify-center rounded-md text-base font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40"
              >
                −
              </button>
              <span className="w-12 text-center text-xs font-semibold text-slate-600">{Math.round(zoom * 100)}%</span>
              <button
                type="button"
                aria-label="Zoom in"
                disabled={zoom >= 1.5}
                onClick={() => setZoom((z) => Math.min(1.5, Math.round((z + 0.1) * 10) / 10))}
                className="flex h-7 w-7 items-center justify-center rounded-md text-base font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40"
              >
                +
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                className="rounded-md px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Reset
              </button>
            </div>
          </div>
          <div className="preview-scroll rounded-2xl border border-slate-200 bg-gradient-to-b from-slate-100 to-slate-200">
            <ScaledSheet sheetRef={sheetRef} zoom={zoom}>
              <CoverPreview data={data} deptName={deptName} deptShort={deptShort} showWatermark={showWatermark} />
            </ScaledSheet>
          </div>
        </section>
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-2xl">
          {toast}
        </div>
      )}
    </main>
  );
}
