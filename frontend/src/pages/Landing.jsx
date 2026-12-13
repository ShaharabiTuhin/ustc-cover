import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiGet } from '../lib/api';

const DOC_TYPES = [
  { type: 'assignment', title: 'Assignment Cover', text: 'Course code, title, assignment number and topic — with your teacher auto-suggested.' },
  { type: 'lab-report', title: 'Lab Report Cover', text: 'The familiar USTC lab format: experiment number and name, Submitted To box, Remark box.' },
  { type: 'lab-index', title: 'Lab Index Page', text: 'A full index table of experiments with dates and page numbers, ready for your lab file.' },
  { type: 'group-project', title: 'Group Project Cover', text: 'For team work — project title plus every group member with contact and roll.' },
  { type: 'proposal', title: 'Proposal Cover', text: 'Project, thesis or research proposal cover with your full team listed by name and student ID.' },
];

const STEPS = [
  { n: '1', title: 'Pick a document type', text: 'Assignment, lab report, lab index, group project or proposal — in the Premium sample design or the Classic look.' },
  { n: '2', title: 'Fill in your details', text: 'Choose your department and the course and teacher lists suggest themselves. Your name, contact and roll stay saved in your profile.' },
  { n: '3', title: 'Download & print', text: 'One click gives you a print-ready A4 PDF or JPG — or merge the cover with your assignment PDF into a single file.' },
];

const FAQS = [
  {
    q: 'Is it really free?',
    a: 'Yes — completely free for USTC students. Every cover type, both designs, PDF and JPG download, and the assignment-PDF merge cost nothing.',
  },
  {
    q: 'Do I need to create an account?',
    a: 'No. Guest mode works fully — build and download any cover without signing in. An account only adds saved covers and drafts, history, and auto-filling your own details on every cover.',
  },
  {
    q: 'Can I merge my assignment PDF with the cover?',
    a: 'Yes. Attach your assignment PDF in the builder and download one combined file with the cover as the first page. The merging happens in your browser — your file is never uploaded or stored.',
  },
  {
    q: "What if my course or teacher isn't listed?",
    a: "Just type the name manually — every field accepts free text. For a missing teacher you can also use the 'Teacher not listed?' AI search in the builder, or send a request from the Suggestions page and the admin will add it after verifying.",
  },
  {
    q: 'Will the cover print correctly on A4?',
    a: 'Yes. The cover is generated at exact A4 size with a staple margin on the left. Print at 100% scale (not "fit to page") and it will match the preview exactly.',
  },
  {
    q: 'Where does the teacher/course data come from?',
    a: "From USTC's official website (ustc.ac.bd). The lists are kept up to date by the admin, with AI verification against the official site when a teacher is searched.",
  },
];

const GALLERY = [
  { src: '/campus-building.jpg', label: 'The main academic building' },
  { src: '/campus-courtyard.jpg', label: 'The campus courtyard' },
  { src: '/campus-convocation.jpg', label: 'Convocation ceremony' },
  { src: '/campus-graduates.jpg', label: 'Our graduates' },
];

// Frosted-glass panel used across the page.
const glass = 'rounded-3xl border border-white/25 bg-white/10 shadow-[0_18px_50px_rgba(2,25,18,0.4)] backdrop-blur-xl';

export default function Landing() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    apiGet('/api/stats').then(setStats).catch(() => {});
  }, []);

  return (
    <main>
      {/* Hero — convocation photo under a deep-green wash, glass content panel */}
      <section className="relative overflow-hidden bg-ustc-navy text-white">
        <img
          src="/campus-convocation.jpg"
          alt="USTC convocation"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#04150f]/95 via-[#07271c]/88 to-[#00703c]/55" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 lg:grid-cols-[1.15fr_0.85fr]">
          <div className={`${glass} p-7 sm:p-9`}>
            <p className="mb-3 inline-block rounded-full border border-emerald-300/40 px-3 py-1 text-xs font-semibold tracking-widest text-emerald-200 uppercase">
              Foy&apos;s Lake · Zakir Hossain Road · Chattogram 4202
            </p>
            <h1 className="font-display text-4xl leading-tight font-bold sm:text-5xl">
              Create professional <span className="text-emerald-300">USTC</span> cover pages in seconds
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-emerald-50/90">
              Assignment covers, lab reports and lab index pages for the University of Science and Technology
              Chittagong — with the real department, course and teacher lists built in, a live A4 preview and
              instant PDF download. No watermark, free forever.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/create" className="rounded-lg bg-ustc-green px-6 py-3 font-bold text-white shadow-lg shadow-emerald-950/40 transition hover:bg-ustc-deep">
                Create your cover — it&apos;s free
              </Link>
              <Link to="/create?type=lab-report" className="rounded-lg border border-white/40 bg-white/10 px-6 py-3 font-semibold text-white backdrop-blur transition hover:bg-white/20">
                Make a lab report cover
              </Link>
            </div>
            {stats && (
              <dl className="mt-9 grid max-w-md grid-cols-3 gap-3 text-center">
                {[
                  [stats.teachers, 'Teachers listed'],
                  [stats.courses, 'Courses listed'],
                  [stats.departments, 'Departments'],
                ].map(([v, l]) => (
                  <div key={l} className="rounded-2xl border border-white/20 bg-white/10 px-2 py-3 backdrop-blur">
                    <dt className="sr-only">{l}</dt>
                    <dd className="text-2xl font-bold text-emerald-300">{v}+</dd>
                    <dd className="text-xs text-emerald-50/75">{l}</dd>
                  </div>
                ))}
              </dl>
            )}
            <div className="mt-8 flex items-start gap-2.5 rounded-2xl border border-emerald-200/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-50/95">
              <svg className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="4" y="11" width="16" height="10" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
              <p>
                <strong className="text-white">Concerned about your data?</strong> You can use this site
                completely anonymously — no login, no account. Nothing is stored unless you choose to save it.
              </p>
            </div>
          </div>
          <div className="hidden justify-center lg:flex">
            <div className={`${glass} rotate-2 p-3`}>
              <img src="/ustc-logo.png" alt="USTC crest" className="h-72 w-auto rounded-2xl bg-white p-2" />
              <p className="mt-3 pb-1 text-center font-display text-sm font-bold tracking-wide text-white uppercase">
                University of Science and
                <br />
                Technology Chittagong
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Document types — glass cards on a deep green band */}
      <section className="relative overflow-hidden bg-gradient-to-b from-ustc-navy via-[#0a2e21] to-ustc-navy">
        <div className="mx-auto max-w-7xl px-4 py-14">
          <h2 className="font-display text-3xl font-bold text-white">What can you make?</h2>
          <p className="mt-2 text-emerald-100/75">Five document types, two designs — Premium follows the approved USTC sample format.</p>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {DOC_TYPES.map((d) => (
              <Link
                key={d.type}
                to={`/create?type=${d.type}`}
                className="group rounded-3xl border border-white/20 bg-white/10 p-5 shadow-lg backdrop-blur-xl transition hover:-translate-y-1 hover:bg-white/15 hover:shadow-2xl"
              >
                <div className="mb-3 flex h-24 items-start justify-between rounded-2xl border border-white/15 bg-white/10 p-3">
                  <img src="/ustc-logo.png" alt="" className="h-16 w-auto rounded-lg bg-white/90 p-0.5" />
                  <span className="font-display text-xs font-bold tracking-widest text-emerald-200 uppercase">{d.type.replace('-', ' ')}</span>
                </div>
                <h3 className="font-display text-lg font-bold text-white">{d.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-emerald-50/80">{d.text}</p>
                <span className="mt-3 inline-block text-sm font-semibold text-emerald-300">Start now →</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Campus gallery */}
      <section className="mx-auto max-w-7xl px-4 py-14">
        <h2 className="font-display text-3xl font-bold text-ustc-navy">Our campus</h2>
        <p className="mt-2 text-slate-600">University of Science and Technology Chittagong, at Foy&apos;s Lake.</p>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {GALLERY.map((g) => (
            <figure key={g.src} className="group relative overflow-hidden rounded-3xl shadow-md ring-1 ring-slate-900/10">
              <img src={g.src} alt={g.label} className="h-56 w-full object-cover transition duration-500 group-hover:scale-105" />
              <figcaption className="absolute inset-x-3 bottom-3 rounded-2xl border border-white/30 bg-slate-950/35 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-md">
                {g.label}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-ustc-cream">
        <div className="mx-auto max-w-7xl px-4 py-14">
          <h2 className="font-display text-3xl font-bold text-ustc-navy">How it works</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.n} className="rounded-3xl border border-white/60 bg-white/70 p-6 shadow-sm ring-1 ring-emerald-950/5 backdrop-blur">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ustc-green font-display text-lg font-bold text-white">
                  {s.n}
                </span>
                <h3 className="mt-4 font-display text-lg font-bold text-ustc-navy">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{s.text}</p>
              </div>
            ))}
          </div>
          <div className="relative mt-10 overflow-hidden rounded-3xl text-center text-white shadow-xl">
            <img src="/campus-courtyard.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-ustc-navy/80" />
            <div className="relative px-6 py-10">
              <h3 className="font-display text-2xl font-bold">Ready to create your perfect cover?</h3>
              <p className="mx-auto mt-2 max-w-lg text-sm text-emerald-50/85">
                No account needed — use it completely anonymously. Or create a free account to save your
                details once and reuse them on every cover.
              </p>
              <Link to="/create" className="mt-5 inline-block rounded-lg bg-ustc-green px-6 py-3 font-bold text-white transition hover:bg-ustc-deep">
                Open the cover builder
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-4xl px-4 py-14">
        <h2 className="font-display text-3xl font-bold text-ustc-navy">Frequently asked questions</h2>
        <p className="mt-2 text-slate-600">Everything students usually ask before their first cover.</p>
        <div className="mt-8 space-y-3">
          {FAQS.map((f) => (
            <details key={f.q} className="group rounded-2xl border border-slate-200 bg-white shadow-sm">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 font-display font-bold text-ustc-navy [&::-webkit-details-marker]:hidden">
                {f.q}
                <span className="shrink-0 text-ustc-green transition-transform duration-200 group-open:rotate-45">+</span>
              </summary>
              <p className="px-5 pb-5 text-sm leading-relaxed text-slate-600">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}
