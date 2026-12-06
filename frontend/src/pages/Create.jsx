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
// scaled height, so the preview never causes sideways scrolling.
function ScaledSheet({ sheetRef, children }) {
  const wrapRef = useRef(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const update = () => setScale(Math.min(1, el.clientWidth / 794));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={wrapRef}>
      <div style={{ width: 794 * scale, height: 1123 * scale, margin: '0 auto', overflow: 'hidden' }}>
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
];

const SEMESTERS = [
  'Spring 2025', 'Fall 2025', 'Spring 2026', 'Fall 2026', 'Spring 2027', 'Fall 2027',
  '1st Year 1st Semester', '1st Year 2nd Semester', '2nd Year 1st Semester', '2nd Year 2nd Semester',
  '3rd Year 1st Semester', '3rd Year 2nd Semester', '4th Year 1st Semester', '4th Year 2nd Semester',
];

const today = () => new Date().toISOString().slice(0, 10);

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
};

function SuggestInput({ label, value, onChange, onPick, items, getLabel, placeholder }) {
  const [open, setOpen] = useState(false);
  const matches = useMemo(() => {
    const q = (value || '').toLowerCase();
    if (!q) return items.slice(0, 8);
    return items.filter((it) => getLabel(it).toLowerCase().includes(q)).slice(0, 8);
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
      {open && matches.length > 0 && (
        <ul className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-slate-200 bg-white shadow-xl">
          {matches.map((it, i) => (
            <li key={i}>
              <button
                type="button"
                className="w-full px-3 py-2 text-left text-sm hover:bg-emerald-50"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onPick(it);
                  setOpen(false);
                }}
              >
                {getLabel(it)}
              </button>
            </li>
          ))}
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
  const [teachers, setTeachers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [data, setData] = useState(() => {
    const fromHistory = location.state?.coverData;
    if (fromHistory) return { ...blank, ...fromHistory };
    const t = params.get('type');
    return { ...blank, type: TYPES.some((x) => x.key === t) ? t : 'assignment' };
  });
  const [busy, setBusy] = useState('');
  const [note, setNote] = useState('');
  const [attach, setAttach] = useState(null);
  const fileRef = useRef(null);
  const sheetRef = useRef(null);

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

  useEffect(() => {
    const fallbackTeachers = localTeachers.filter((t) => t.department === data.department);
    const fallbackCourses = localCourses[data.department] || [];
    apiGet(`/api/teachers?department=${encodeURIComponent(data.department)}`)
      .then((list) => setTeachers(Array.isArray(list) && list.length ? list : fallbackTeachers))
      .catch(() => setTeachers(fallbackTeachers));
    apiGet(`/api/courses?department=${encodeURIComponent(data.department)}`)
      .then((list) => setCourses(Array.isArray(list) && list.length ? list : fallbackCourses))
      .catch(() => setCourses(fallbackCourses));
  }, [data.department]);

  const dept = departments.find((d) => d.code === data.department);
  const deptName = dept?.name || '';
  const deptShort = dept?.short || '';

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

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-ustc-navy">Create your cover page</h1>
          <p className="mt-1 text-sm text-slate-600">
            {user ? `Signed in as ${user.name}. Your profile details are filled in for you.` : 'Guest mode — everything works. Sign in only if you want to save covers and history.'}
          </p>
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
            <div className="col-span-2">
              <label className={labelCls}>Semester</label>
              <select className={inputCls} value={data.semester} onChange={(e) => set('semester', e.target.value)}>
                <optgroup label="Term">
                  {SEMESTERS.slice(0, 6).map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </optgroup>
                <optgroup label="Year – Semester">
                  {SEMESTERS.slice(6).map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </optgroup>
              </select>
            </div>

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

          <div className="mt-5 space-y-2 border-t border-slate-100 pt-4">
            <div className="grid grid-cols-2 gap-2">
              <button disabled={!!busy} onClick={() => runExport('pdf')} className="rounded-lg bg-ustc-green px-4 py-2.5 text-sm font-bold text-white transition hover:bg-ustc-deep disabled:opacity-50">
                {busy === 'pdf' ? 'Preparing…' : 'Download PDF'}
              </button>
              <button disabled={!!busy} onClick={() => runExport('jpg')} className="rounded-lg bg-ustc-navy px-4 py-2.5 text-sm font-bold text-white transition hover:bg-ustc-navy-2 disabled:opacity-50">
                {busy === 'jpg' ? 'Preparing…' : 'Download JPG'}
              </button>
            </div>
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
          <p className="mb-2 text-xs font-bold tracking-widest text-slate-500 uppercase">Live A4 preview</p>
          <div className="preview-scroll rounded-2xl border border-slate-200 bg-gradient-to-b from-slate-100 to-slate-200">
            <ScaledSheet sheetRef={sheetRef}>
              <CoverPreview data={data} deptName={deptName} deptShort={deptShort} />
            </ScaledSheet>
          </div>
        </section>
      </div>
    </main>
  );
}
