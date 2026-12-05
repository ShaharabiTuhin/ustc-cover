import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-ustc-navy text-emerald-50/80">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-3">
        <div>
          <span className="inline-block rounded-md bg-white px-2 py-1">
            <img src="/ustc-wordmark.png" alt="USTC" className="h-8 w-auto" />
          </span>
          <p className="mt-3 text-sm leading-relaxed">
            A cover page generator for the students of the University of Science and Technology Chittagong —
            assignment covers, lab reports, lab index pages and group project covers, ready to print.
          </p>
        </div>
        <div className="text-sm">
          <h4 className="mb-2 font-semibold text-white">Quick links</h4>
          <ul className="space-y-1.5">
            <li><Link className="hover:text-white" to="/create">Create a cover</Link></li>
            <li><Link className="hover:text-white" to="/create?type=lab-report">Lab report cover</Link></li>
            <li><Link className="hover:text-white" to="/create?type=lab-index">Lab index page</Link></li>
            <li><Link className="hover:text-white" to="/register">Create an account</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <h4 className="mb-2 font-semibold text-white">Campus</h4>
          <p className="leading-relaxed">
            University of Science and Technology Chittagong
            <br />
            Foy's Lake, Zakir Hossain Road,
            <br />
            Chattogram 4202, Bangladesh
          </p>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} USTC Cover Page. Made for USTC students.</p>
          <p className="text-emerald-50/60">This is a student project and is not officially affiliated with USTC.</p>
        </div>
      </div>
    </footer>
  );
}
