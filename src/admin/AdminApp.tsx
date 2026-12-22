import React, { useEffect, useState } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Activity, ArrowLeft, BookText, Cpu, CreditCard, LayoutDashboard, Mail, Menu, ScrollText, Server, Settings2, Users } from 'lucide-react';
import api from '../hooks/useApi';
import { ToastHost, Loading } from './ui';
import Overview from './pages/Overview';
import Live from './pages/Live';
import UsersPage from './pages/Users';
import UserDetail from './pages/UserDetail';
import Payments from './pages/Payments';
import AiCosts from './pages/AiCosts';
import Emails from './pages/Emails';
import System from './pages/System';
import SettingsPage from './pages/Settings';
import Rules from './pages/Rules';
import Audit from './pages/Audit';
import './admin.css';

const NAV: Array<{ group: string; items: Array<{ to: string; label: string; icon: any; live?: boolean }> }> = [
  { group: 'Monitor', items: [
    { to: '/admin/overview', label: 'Overview', icon: LayoutDashboard },
    { to: '/admin/live', label: 'Live', icon: Activity, live: true },
  ] },
  { group: 'Customers', items: [
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/admin/payments', label: 'Payments', icon: CreditCard },
    { to: '/admin/emails', label: 'Emails', icon: Mail },
  ] },
  { group: 'Platform', items: [
    { to: '/admin/ai-costs', label: 'AI costs', icon: Cpu },
    { to: '/admin/system', label: 'System health', icon: Server },
    { to: '/admin/rules', label: 'Agent rules', icon: BookText },
    { to: '/admin/settings', label: 'Settings', icon: Settings2 },
    { to: '/admin/audit', label: 'Audit log', icon: ScrollText },
  ] },
];
const TITLES: Record<string, string> = Object.fromEntries(NAV.flatMap((g) => g.items.map((i) => [i.to.split('/')[2], i.label])));

export default function AdminApp() {
  const [me, setMe] = useState<any>(undefined);
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => { api.get('/auth/me').then((r) => setMe(r.data)).catch(() => setMe(null)); }, []);
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [loc.pathname]);
  useEffect(() => { document.title = `${TITLES[loc.pathname.split('/')[2]] || 'Admin'} · DevMind admin`; }, [loc.pathname]);

  if (me === undefined) return <div className="adm" style={{ display: 'block', padding: 28 }}><Loading rows={3} /></div>;
  if (!me?.is_admin) return <div className="adm" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
    <div className="card" style={{ padding: 28, maxWidth: 380, textAlign: 'center' }}><h3 style={{ margin: '0 0 6px' }}>This area is for admins</h3>
      <p className="mut" style={{ margin: '0 0 16px' }}>Your account doesn't have admin access.</p><a className="btn pri" href="/">Go to your dashboard</a></div></div>;

  const section = loc.pathname.split('/')[2] || 'overview';
  return (
    <ToastHost>
      <div className={`adm${open ? ' nav-open' : ''}`}>
        <aside className="adm-side" aria-label="Admin navigation">
          <div className="adm-brand"><img src="/logo.svg" alt="" /><div><b>DevMind</b><span>Admin console</span></div></div>
          {NAV.map((g) => <React.Fragment key={g.group}>
            <div className="adm-grp">{g.group}</div>
            {g.items.map((it) => { const I = it.icon; return <NavLink key={it.to} to={it.to} className={({ isActive }) => `adm-nav${isActive ? ' on' : ''}`}><I />{it.label}{it.live && <span className="live-dot" />}</NavLink>; })}
          </React.Fragment>)}
          <div className="foot">
            <a className="adm-nav" href="/"><ArrowLeft />Back to my dashboard</a>
            <div className="adm-nav" style={{ cursor: 'default' }}><span className="av" style={{ width: 22, height: 22, fontSize: 11, background: '#2e2e35' }}>{(me.name || me.email || 'A')[0].toUpperCase()}</span><span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{me.email}</span></div>
          </div>
        </aside>
        <div className="adm-scrim" onClick={() => setOpen(false)} />
        <div className="adm-main">
          <header className="adm-top">
            <button className="adm-menu" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={18} /></button>
            <div className="crumb">Admin / <b>{section === 'users' && loc.pathname.split('/')[3] ? 'User' : TITLES[section] || 'Overview'}</b></div>
            <div className="sp" />
          </header>
          <main className="adm-body">
            <Routes>
              <Route index element={<Navigate to="overview" replace />} />
              <Route path="overview" element={<Overview />} />
              <Route path="live" element={<Live />} />
              <Route path="users" element={<UsersPage />} />
              <Route path="users/:id" element={<UserDetail meId={me.id} />} />
              <Route path="payments" element={<Payments />} />
              <Route path="ai-costs" element={<AiCosts />} />
              <Route path="emails" element={<Emails />} />
              <Route path="system" element={<System />} />
              <Route path="rules" element={<Rules />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="audit" element={<Audit />} />
              <Route path="*" element={<Navigate to="overview" replace />} />
            </Routes>
          </main>
        </div>
      </div>
    </ToastHost>
  );
}
