import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiGet } from '../lib/api';

const DOC_TYPES = [
  { type: 'assignment', title: 'Assignment Cover', text: 'Course code, title, assignment number and topic — with your teacher auto-suggested.' },
  { type: 'lab-report', title: 'Lab Report Cover', text: 'The familiar USTC lab format: experiment number and name, Submitted To box, Remark box.' },
  { type: 'lab-index', title: 'Lab Index Page', text: 'A full index table of experiments with dates and page numbers, ready for your lab file.' },
  { type: 'group-project', title: 'Group Project Cover', text: 'For team work — project title plus every group member with ID and roll.' },
];

const STEPS = [
  { n: '1', title: 'Pick a document type', text: 'Assignment, lab report, lab index or group project — in the Premium sample design or the Classic look.' },
  { n: '2', title: 'Fill in your details', text: 'Choose your department and the course and teacher lists suggest themselves. Your name, ID and roll stay saved in your profile.' },
  { n: '3', title: 'Download & print', text: 'One click gives you a print-ready A4 PDF or JPG — or merge the cover with your assignment PDF into a single file.' },
];

export default function Landing() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    apiGet('/api/stats').then(setStats).catch(() => {});
  }, []);

  return (
    <main>
      {/* Hero */}
      <section className="bg-ustc-navy text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <p className="mb-3 inline-block rounded-full border border-emerald-300/40 px-3 py-1 text-xs font-semibold tracking-widest text-emerald-200 uppercase">
              Foy's Lake · Zakir Hossain Road · Chattogram 4202
            </p>
            <h1 className="font-display text-4xl leading-tight font-bold sm:text-5xl">
              Create professional <span className="text-ustc-green">USTC</span> cover pages in seconds
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-emerald-50/85">
              Assignment covers, lab reports and lab index pages for the University of Science and Technology
              Chittagong — with the real department, course and teacher lists built in, a live A4 preview and
              instant PDF download. No watermark, free forever.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/create" className="rounded-lg bg-ustc-green px-6 py-3 font-bold text-white shadow-lg shadow-emerald-900/40 transition hover:bg-ustc-deep">
                Create your cover — it's free
              </Link>
              <Link to="/create?type=lab-report" className="rounded-lg border border-white/30 px-6 py-3 font-semibold text-white transition hover:bg-white/10">
                Make a lab report cover
              </Link>
            </div>
            {stats && (
              <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 text-center">
                {[
                  [stats.teachers, 'Teachers listed'],
                  [stats.courses, 'Courses listed'],
                  [stats.departments, 'Departments'],
                ].map(([v, l]) => (
                  <div key={l} className="rounded-xl bg-white/5 px-2 py-3 ring-1 ring-white/10">
                    <dt className="sr-only">{l}</dt>
                    <dd className="text-2xl font-bold text-emerald-300">{v}+</dd>
                    <dd className="text-xs text-emerald-50/70">{l}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
          <div className="hidden justify-center lg:flex">
            <div className="rounded-3xl bg-white p-8 shadow-2xl">
              <img src="/ustc-logo.png" alt="USTC crest" className="h-72 w-auto" />
              <p className="mt-4 text-center font-display text-sm font-bold tracking-wide text-ustc-dark uppercase">
                University of Science and<br />Technology Chittagong
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Document types */}
      <section className="mx-auto max-w-7xl px-4 py-14">
        <h2 className="font-display text-3xl font-bold text-ustc-navy">What can you make?</h2>
        <p className="mt-2 text-slate-600">Four document types, two designs — Premium follows the approved USTC sample format.</p>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {DOC_TYPES.map((d) => (
            <Link
              key={d.type}
              to={`/create?type=${d.type}`}
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-ustc-green hover:shadow-lg"
            >
              <div className="mb-3 flex h-24 items-start justify-between rounded-xl bg-gradient-to-br from-emerald-50 to-ustc-cream p-3">
                <img src="/ustc-logo.png" alt="" className="h-14 w-auto opacity-90" />
                <span className="font-display text-xs font-bold tracking-widest text-ustc-deep uppercase">{d.type.replace('-', ' ')}</span>
              </div>
              <h3 className="font-display text-lg font-bold text-ustc-navy group-hover:text-ustc-deep">{d.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{d.text}</p>
              <span className="mt-3 inline-block text-sm font-semibold text-ustc-green">Start now →</span>
            </Link>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-ustc-cream">
        <div className="mx-auto max-w-7xl px-4 py-14">
          <h2 className="font-display text-3xl font-bold text-ustc-navy">How it works</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.n} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-emerald-900/5">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ustc-green font-display text-lg font-bold text-white">
                  {s.n}
                </span>
                <h3 className="mt-4 font-display text-lg font-bold text-ustc-navy">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{s.text}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 rounded-2xl bg-ustc-navy px-6 py-8 text-center text-white">
            <h3 className="font-display text-2xl font-bold">Ready to create your perfect cover?</h3>
            <p className="mx-auto mt-2 max-w-lg text-sm text-emerald-50/80">
              Guest mode works right away. Create a free account to save your details once and reuse them on every cover.
            </p>
            <Link to="/create" className="mt-5 inline-block rounded-lg bg-ustc-green px-6 py-3 font-bold text-white transition hover:bg-ustc-deep">
              Open the cover builder
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
