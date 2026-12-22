import React, { useEffect, useMemo, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { BarChart3, Blocks, BookOpen, Download, Home, Menu, Mic, Search, Settings, Shield, SlidersHorizontal } from 'lucide-react';
import api from '../hooks/useApi';
import '../panel.css';

export const VS_MARKETPLACE = 'https://marketplace.visualstudio.com/items?itemName=singhji-tech.devmind-agent';
export const OPEN_VSX = 'https://open-vsx.org/extension/singhji-tech/devmind-agent';

type Me = { name?: string; email?: string; is_admin?: boolean; plan?: string };

type Item = { to: string; label: string; icon: React.ReactNode; end?: boolean; external?: boolean };

export default function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [me, setMe] = useState<Me | null>(null);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [ann, setAnn] = useState<{ text: string; level: string } | null>(null);
  useEffect(() => { setOpen(false); }, [location.pathname]);
  useEffect(() => {
    api.get('/public/status').then((r) => {
      const t = String(r.data?.announcement || '');
      if (t && localStorage.getItem('devmind_ann_closed') !== t) setAnn({ text: t, level: r.data.level || 'info' });
    }).catch(() => {});
  }, []);

  useEffect(() => { api.get('/auth/me').then((r) => setMe(r.data)).catch(() => setMe(null)); }, []);

  const sections = useMemo(() => {
    const s: Array<{ title?: string; items: Item[] }> = [
      { items: [{ to: '/', label: 'Overview', icon: <Home size={17} />, end: true }] },
      { title: 'Products', items: [
        { to: '/editor', label: 'DevMind for editors', icon: <Blocks size={17} /> },
        { to: '/agent', label: 'Agent, rules & memory', icon: <SlidersHorizontal size={17} /> },
        { to: '/voice', label: 'Voice input', icon: <Mic size={17} /> },
      ] },
      { title: 'Management', items: [
        { to: '/billing', label: 'Usage & billing', icon: <BarChart3 size={17} /> },
      ] },
      { title: 'Resources', items: [
        { to: '/home', label: 'DevMind website', icon: <BookOpen size={17} />, external: true },
      ] },
    ];
    if (me?.is_admin) s.push({ title: 'Admin', items: [{ to: '/admin/overview', label: 'Admin console', icon: <Shield size={17} /> }] });
    if (!q.trim()) return s;
    const needle = q.toLowerCase();
    return s.map((x) => ({ ...x, items: x.items.filter((i) => i.label.toLowerCase().includes(needle)) })).filter((x) => x.items.length);
  }, [me, q]);

  if (location.pathname.startsWith('/admin')) return <div>{children}</div>;

  const initial = (me?.name || me?.email || 'D').trim()[0]?.toUpperCase() || 'D';

  return (
    <div className={`ws${open ? ' nav-open' : ''}`}>
      <div className="ws-scrim" onClick={() => setOpen(false)} />
      <aside className="ws-side">
        <NavLink to="/" className="ws-brand" end>
          <img className="lg-img" src="/logo.svg" alt="DevMind" />
          <div><b>DevMind</b><span>by SinghJi Tech</span></div>
        </NavLink>
        <label className="ws-search">
          <Search size={16} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label="Search pages"
            onKeyDown={(e) => { if (e.key === 'Enter') { const first = sections[0]?.items[0]; if (first) { navigate(first.to); setQ(''); } } }} />
        </label>
        {sections.map((sec, i) => (
          <div key={i}>
            {sec.title && <div className="ws-sec">{sec.title}</div>}
            {sec.items.map((it) => it.external
              ? <a key={it.to} href={it.to} className="ws-link">{it.icon}<span>{it.label}</span></a>
              : <NavLink key={it.to} to={it.to} end={it.end} className={({ isActive }) => `ws-link${isActive ? ' active' : ''}`}>{it.icon}<span>{it.label}</span></NavLink>)}
          </div>
        ))}
        <div className="ws-foot">
          <a className="ws-pill" href={VS_MARKETPLACE} target="_blank" rel="noreferrer"><Download size={16} />Install extension</a>
          <NavLink to="/settings" className={({ isActive }) => `ws-link${isActive ? ' active' : ''}`}><Settings size={17} /><span>My settings</span></NavLink>
          <NavLink to="/settings" className="ws-user">
            <div className="ws-av">{initial}</div>
            <div className="who"><b>{me?.name || 'Your account'}</b><span>{(me?.plan || 'free').replace(/^./, (c) => c.toUpperCase())}</span></div>
          </NavLink>
        </div>
      </aside>
      <div style={{ minWidth: 0 }}>
        <div className="ws-mtop"><button onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={18} /></button><span className="b"><img src="/logo.svg" alt="" />DevMind</span></div>
        <main className="ws-main"><div className="ws-wrap">
          {ann && <div className={`ws-ann ${ann.level}`} role="status"><span>{ann.text}</span><button aria-label="Dismiss" onClick={() => { localStorage.setItem('devmind_ann_closed', ann.text); setAnn(null); }}>×</button></div>}
          {children}
        </div></main>
      </div>
    </div>
  );
}
