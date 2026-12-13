import { useEffect, useRef, useState } from 'react';
import { apiGet } from '../lib/api';

const SEEN_KEY = 'ustc_notif_seen_at';

// Header bell: shows active broadcasts (site announcements / feature
// updates) as notifications. Unread = published after the last time the
// panel was opened on this device.
export default function NotificationBell() {
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    apiGet('/api/broadcasts/active')
      .then((list) => {
        if (!Array.isArray(list)) return;
        const sorted = [...list].sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
        );
        setItems(sorted);
        const seenAt = Number(localStorage.getItem(SEEN_KEY) || 0);
        setUnread(sorted.filter((n) => new Date(n.createdAt).getTime() > seenAt).length);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const toggle = () => {
    setOpen((v) => {
      const next = !v;
      if (next) {
        try {
          localStorage.setItem(SEEN_KEY, String(Date.now()));
        } catch {}
        setUnread(0);
      }
      return next;
    });
  };

  return (
    <div className="relative" ref={wrapRef}>
      <button
        type="button"
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        onClick={toggle}
        className="relative rounded-md border border-emerald-300/50 p-1.5 text-emerald-50 transition hover:bg-white/10"
      >
        <svg
          className="h-5 w-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unread > 0 && (
          <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 max-w-[90vw] overflow-hidden rounded-xl border border-slate-200 bg-white text-left shadow-2xl">
          <p className="border-b border-slate-100 px-4 py-2.5 text-xs font-bold tracking-wide text-slate-500 uppercase">
            Notifications
          </p>
          {items.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-slate-500">No notifications yet.</p>
          ) : (
            <ul className="max-h-80 divide-y divide-slate-100 overflow-auto">
              {items.map((n) => (
                <li key={n.id} className="px-4 py-3">
                  <p className="text-sm font-semibold text-slate-800">{n.title}</p>
                  <p className="mt-0.5 text-sm leading-relaxed whitespace-pre-wrap break-words text-slate-600">{n.message}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {n.createdAt ? new Date(n.createdAt).toLocaleDateString() : ''}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
