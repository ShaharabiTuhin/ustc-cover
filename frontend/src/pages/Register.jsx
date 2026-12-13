import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import localDepartments from '../data/departments.json';
import { apiGet, apiPost } from '../lib/api';
import { useAuth } from '../lib/auth';
import PasswordInput from '../components/PasswordInput';

const inputCls = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-ustc-green focus:ring-2 focus:ring-ustc-green/25';
const labelCls = 'mb-1 block text-xs font-semibold tracking-wide text-slate-600 uppercase';

export default function Register() {
  const { loginWith } = useAuth();
  const navigate = useNavigate();
  const [departments, setDepartments] = useState(localDepartments);
  const [form, setForm] = useState({
    name: '', email: '', password: '',
    studentId: '', rollNo: '', department: 'CSE', semester: 'Spring 2026', section: '', batch: '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    apiGet('/api/departments').then((list) => { if (Array.isArray(list) && list.length) setDepartments(list); }).catch(() => {});
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await apiPost('/api/auth/register', form);
      loginWith(res.token, res.user);
      navigate('/create');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto max-w-lg px-4 py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
        <h1 className="text-center font-display text-2xl font-bold text-ustc-navy">Create your account</h1>
        <p className="mt-1 text-center text-sm text-slate-600">
          Any email works — USTC does not publish a student email domain. Your details below are saved to your
          profile and filled into every cover automatically.
        </p>
        <form onSubmit={submit} className="mt-6 grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className={labelCls}>Full name</label>
            <input required className={inputCls} value={form.name} onChange={(e) => set('name', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Email</label>
            <input type="email" required className={inputCls} value={form.email} onChange={(e) => set('email', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Password (min 6 characters)</label>
            <PasswordInput required minLength={6} className={inputCls} value={form.password} onChange={(e) => set('password', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>ID No</label>
            <input className={inputCls} value={form.studentId} onChange={(e) => set('studentId', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Roll No</label>
            <input className={inputCls} value={form.rollNo} onChange={(e) => set('rollNo', e.target.value)} />
          </div>
          <div className="col-span-2">
            <label className={labelCls}>Department</label>
            <select className={inputCls} value={form.department} onChange={(e) => set('department', e.target.value)}>
              {departments.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Semester</label>
            <input className={inputCls} value={form.semester} onChange={(e) => set('semester', e.target.value)} placeholder="Spring 2026" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Section</label>
              <input className={inputCls} value={form.section} onChange={(e) => set('section', e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Batch</label>
              <input className={inputCls} value={form.batch} onChange={(e) => set('batch', e.target.value)} />
            </div>
          </div>
          {error && <p className="col-span-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{error}</p>}
          <button disabled={busy} className="col-span-2 rounded-lg bg-ustc-green py-2.5 font-bold text-white transition hover:bg-ustc-deep disabled:opacity-50">
            {busy ? 'Creating…' : 'Create account'}
          </button>
        </form>
        <p className="mt-5 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-ustc-deep underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
