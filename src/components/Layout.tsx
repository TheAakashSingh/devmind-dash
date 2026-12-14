import React, { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { CreditCard, Gauge, LogOut, Plug, Shield, SlidersHorizontal } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import api from '../hooks/useApi';
import '../panel.css';

const LIMITS: Record<string, number> = { free: 20, solo: 100, pro: 500, team: 2000 };

type Me = { name?: string; email?: string; is_admin?: boolean; plan?: string };

export default function Layout({ children }: { children: React.ReactNode }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [me, setMe] = useState<Me | null>(null);
  const [used, setUsed] = useState<number | null>(null);

  useEffect(() => {
    api.get('/auth/me').then((r) => setMe(r.data)).catch(() => setMe(null));
    api.get('/auth/validate').then((r) => setUsed(r.data?.used ?? null)).catch(() => setUsed(null));
  }, [location.pathname]);

  // The admin console has its own full-width layout.
  if (location.pathname.startsWith('/admin')) {
    return <div className="up-main" style={{ padding: 0 }}>{children}</div>;
  }

  const plan = (me?.plan || 'free').toLowerCase();
  const limit = LIMITS[plan] ?? LIMITS.free;
  const pct = used === null ? 0 : Math.min(100, Math.round((used / limit) * 100));
  const initial = (me?.name || me?.email || 'D').trim()[0]?.toUpperCase() || 'D';

  const links = [
    { to: '/', label: 'Overview', icon: <Gauge size={16} /> },
    { to: '/api-key', label: 'Extension setup', icon: <Plug size={16} /> },
    { to: '/ai-studio', label: 'Agent settings', icon: <SlidersHorizontal size={16} /> },
    { to: '/billing', label: 'Plan & billing', icon: <CreditCard size={16} /> },
  ];

  return (
    <div className="up-shell">
      <aside className="up-side">
        <NavLink to="/" className="up-brand"><span className="lg">dm</span>DevMind</NavLink>
        <nav className="up-nav">
          <div className="up-nav-h">Workspace</div>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.to === '/'} className={({ isActive }) => `up-link${isActive ? ' active' : ''}`}>
              {l.icon}<span>{l.label}</span>
            </NavLink>
          ))}
          {me?.is_admin && (
            <>
              <div className="up-nav-h">Admin</div>
              <NavLink to="/admin/overview" className="up-link"><Shield size={16} /><span>Admin console</span></NavLink>
            </>
          )}
        </nav>
        <div className="up-side-foot">
          <div className="up-quota">
            <div className="top"><span>Today</span><span className="up-pill">{plan.toUpperCase()}</span></div>
            <div className={`up-bar${pct >= 100 ? ' full' : pct >= 80 ? ' warn' : ''}`}><i style={{ width: `${pct}%` }} /></div>
            <div style={{ marginTop: 8 }}>{used === null ? '—' : `${used} of ${limit} requests used`}</div>
          </div>
          <div className="up-user">
            <div className="up-av">{initial}</div>
            <div className="who"><b>{me?.name || 'Your account'}</b><span>{me?.email || ''}</span></div>
            <button className="up-icon-btn" title="Sign out" aria-label="Sign out" onClick={() => { logout(); navigate('/login'); }}><LogOut size={16} /></button>
          </div>
        </div>
      </aside>
      <main className="up-main"><div className="up-wrap">{children}</div></main>
    </div>
  );
}
