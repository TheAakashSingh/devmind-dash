import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer } from 'recharts';
import api from '../hooks/useApi';

// ── Formatting ───────────────────────────────────────────────────────────────
const nf = new Intl.NumberFormat('en-IN');
export const num = (v: any) => nf.format(Number(v) || 0);
export const compact = (v: any) => { const x = Number(v) || 0; return x >= 1e7 ? (x / 1e7).toFixed(1) + 'Cr' : x >= 1e5 ? (x / 1e5).toFixed(1) + 'L' : x >= 1e3 ? (x / 1e3).toFixed(1) + 'k' : String(Math.round(x)); };
export const inr = (paise: any, dec = false) => '₹' + (Number(paise) / 100).toLocaleString('en-IN', { maximumFractionDigits: dec ? 2 : 0 });
export const rupees = (r: any) => '₹' + Math.round(Number(r) || 0).toLocaleString('en-IN');
export const money = (amount: any, currency: string) => currency === 'USD' ? '$' + (Number(amount) / 100).toFixed(2) : inr(amount);
export const usd = (micro: any) => '$' + (Number(micro) / 1e6).toFixed(2);
export const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);
export const bytes = (b: any) => { const x = Number(b) || 0; if (x > 1e9) return (x / 1e9).toFixed(1) + ' GB'; if (x > 1e6) return (x / 1e6).toFixed(1) + ' MB'; return (x / 1e3).toFixed(0) + ' KB'; };
export function ago(d: any) {
  if (!d) return 'Never';
  const s = Math.round((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 0) { const f = -s; return f < 86400 ? 'in ' + Math.round(f / 3600) + 'h' : 'in ' + Math.round(f / 86400) + 'd'; }
  if (s < 45) return 'just now'; if (s < 3600) return Math.round(s / 60) + 'm ago'; if (s < 86400) return Math.round(s / 3600) + 'h ago';
  if (s < 86400 * 30) return Math.round(s / 86400) + 'd ago';
  return date(d);
}
export const date = (d: any) => d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
export const dateTime = (d: any) => d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '—';
export const dayLabel = (d: any) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
export const duration = (sec: number) => { const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60); return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`; };
export const errMsg = (e: any) => e?.response?.data?.error || e?.message || 'Something went wrong.';

// ── Data hook with optional polling (pauses while the tab is hidden) ────────
export function useData<T = any>(url: string | null, pollMs = 0) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [at, setAt] = useState<number>(0);
  const seq = useRef(0);
  const load = useCallback(async () => {
    if (!url) return;
    const id = ++seq.current;
    try { const r = await api.get(url); if (id === seq.current) { setData(r.data); setError(null); setAt(Date.now()); } }
    catch (e) { if (id === seq.current) setError(errMsg(e)); }
    finally { if (id === seq.current) setLoading(false); }
  }, [url]);
  useEffect(() => { setLoading(true); load(); }, [load]);
  useEffect(() => {
    if (!pollMs) return;
    const t = setInterval(() => { if (!document.hidden) load(); }, pollMs);
    return () => clearInterval(t);
  }, [load, pollMs]);
  return { data, error, loading, reload: load, at, setData };
}

// ── Toasts ──────────────────────────────────────────────────────────────────
type Toast = { id: number; text: string; bad?: boolean };
const ToastCtx = createContext<(text: string, bad?: boolean) => void>(() => {});
export function ToastHost({ children }: { children: React.ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const push = useCallback((text: string, bad?: boolean) => {
    const id = Date.now() + Math.random();
    setList((l) => [...l, { id, text, bad }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), bad ? 6000 : 3200);
  }, []);
  return <ToastCtx.Provider value={push}>{children}<div className="toasts" role="status" aria-live="polite">{list.map((t) => <div key={t.id} className={`toast${t.bad ? ' bad' : ''}`}>{t.bad ? <AlertCircle color="#f2554b" /> : <CheckCircle2 color="#3fb950" />}<span>{t.text}</span></div>)}</div></ToastCtx.Provider>;
}
export const useToast = () => useContext(ToastCtx);

// ── Building blocks ─────────────────────────────────────────────────────────
export function PageHead({ title, sub, children }: { title: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return <div className="adm-head"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{children && <div className="acts">{children}</div>}</div>;
}
export function Card({ title, sub, actions, children, flush, className = '' }: { title?: React.ReactNode; sub?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode; flush?: boolean; className?: string }) {
  return <section className={`card ${className}`}>{(title || actions) && <div className="card-h"><div><h3>{title}</h3></div><div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>{sub && <span className="s">{sub}</span>}{actions}</div></div>}<div className={`card-b${flush ? ' flush' : ''}`}>{children}</div></section>;
}
export function Delta({ now, prev, invert }: { now: number; prev: number; invert?: boolean }) {
  if (!prev && !now) return null;
  if (!prev) return <span className="delta up">New</span>;
  const d = Math.round(((now - prev) / prev) * 100);
  const good = invert ? d < 0 : d > 0;
  return <span className={`delta ${d === 0 ? 'flat' : good ? 'up' : 'down'}`}>{d > 0 ? '+' : ''}{d}%</span>;
}
export function Spark({ data, k, color = '#4b8cf7' }: { data: any[]; k: string; color?: string }) {
  const id = 'sp' + k + color.replace('#', '');
  return <div className="spark"><ResponsiveContainer><AreaChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity={0.35} /><stop offset="1" stopColor={color} stopOpacity={0} /></linearGradient></defs>
    <Area type="monotone" dataKey={k} stroke={color} strokeWidth={1.5} fill={`url(#${id})`} isAnimationActive={false} /></AreaChart></ResponsiveContainer></div>;
}
export function Kpi({ label, value, sub, icon, spark }: { label: string; value: React.ReactNode; sub?: React.ReactNode; icon?: React.ReactNode; spark?: React.ReactNode }) {
  return <div className="kpi"><div className="l">{icon}{label}</div><div className="v">{value}</div>{sub && <div className="sub">{sub}</div>}{spark}</div>;
}
export function Badge({ tone = '', children }: { tone?: string; children: React.ReactNode }) { return <span className={`bdg ${tone}`}>{children}</span>; }
export function PlanBadge({ plan, expires }: { plan: string; expires?: string | null }) {
  const expired = plan !== 'free' && expires && new Date(expires).getTime() < Date.now();
  if (expired) return <Badge tone="warn">{cap(plan)} · expired</Badge>;
  return <Badge tone={plan === 'free' ? '' : `plan-${plan}`}>{cap(plan)}</Badge>;
}
export const cap = (s: string) => (s || '').replace(/^./, (c) => c.toUpperCase());
const AV = ['#4b8cf7', '#8b6cf7', '#3fb9a5', '#e07a5f', '#d9a23a', '#c560b8', '#5b8def', '#46a35e'];
export function Avatar({ name, email, lg }: { name?: string; email?: string; lg?: boolean }) {
  const s = (name || email || '?').trim(); let h = 0; for (const c of email || s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return <span className={`av${lg ? ' lg' : ''}`} style={{ background: AV[h % AV.length] }}>{s[0]?.toUpperCase()}</span>;
}
export function Meter({ value, max, label }: { value: number; max: number; label?: React.ReactNode }) {
  const p = Math.min(100, pct(value, max));
  return <div className="meter"><span className="t">{label ?? `${num(value)} / ${num(max)}`}</span><div className={`bar ${p >= 90 ? 'bad' : p >= 70 ? 'warn' : ''}`}><i style={{ width: `${Math.max(p, value > 0 ? 3 : 0)}%` }} /></div></div>;
}
export function Seg<T extends string>({ value, options, onChange }: { value: T; options: Array<[T, React.ReactNode, (number | undefined)?]>; onChange: (v: T) => void }) {
  return <div className="seg" role="tablist">{options.map(([v, l, c]) => <button key={v} role="tab" aria-selected={v === value} className={v === value ? 'on' : ''} onClick={() => onChange(v)}>{l}{c !== undefined && <span className="c">{num(c)}</span>}</button>)}</div>;
}
export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button className={`switch${on ? ' on' : ''}`} role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} />;
}
export function Empty({ title, children }: { title: string; children?: React.ReactNode }) { return <div className="empty"><b>{title}</b>{children}</div>; }
export function Skel({ h = 16, w = '100%' }: { h?: number; w?: number | string }) { return <div className="skel" style={{ height: h, width: w }} />; }
export function Loading({ rows = 4 }: { rows?: number }) { return <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>{Array.from({ length: rows }).map((_, i) => <Skel key={i} h={i === 0 ? 90 : 220} />)}</div>; }
export function ErrorBox({ text, retry }: { text: string; retry?: () => void }) { return <div className="err-box">{text} {retry && <button className="btn sm" style={{ marginLeft: 8 }} onClick={retry}>Try again</button>}</div>; }
export function LivePill({ at, paused, onToggle }: { at: number; paused?: boolean; onToggle?: () => void }) {
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 1000); return () => clearInterval(t); }, []);
  const s = at ? Math.max(0, Math.round((Date.now() - at) / 1000)) : 0;
  return <button className="live-pill" onClick={onToggle} style={{ background: 'transparent', cursor: onToggle ? 'pointer' : 'default' }} title={onToggle ? (paused ? 'Resume live updates' : 'Pause live updates') : undefined}>
    <span className={`live-dot${paused ? ' off' : ''}`} />{paused ? 'Paused' : at ? `Live · updated ${s < 2 ? 'now' : s + 's ago'}` : 'Connecting…'}</button>;
}
export function Modal({ open, title, sub, children, footer, onClose }: { open: boolean; title: string; sub?: React.ReactNode; children?: React.ReactNode; footer: React.ReactNode; onClose: () => void }) {
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [open, onClose]);
  if (!open) return null;
  return <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><div className="modal" role="dialog" aria-modal="true" aria-label={title}>
    <div className="modal-h"><h3>{title}</h3>{sub && <p>{sub}</p>}</div>{children && <div className="modal-b">{children}</div>}<div className="modal-f">{footer}</div></div></div>;
}
export function ChartTip({ active, payload, label, fmt, labelFmt }: any) {
  if (!active || !payload?.length) return null;
  return <div className="chart-tip"><b>{labelFmt ? labelFmt(label) : label}</b>{payload.map((p: any) => <div key={p.dataKey}><i style={{ background: p.color || p.stroke || p.fill }} />{p.name}: <span style={{ color: '#ededf0' }}>{fmt ? fmt(p.value, p.dataKey) : num(p.value)}</span></div>)}</div>;
}
export const AX = { stroke: '#686871', fontSize: 11.5, tickLine: false, axisLine: false } as const;
export const GRID = { stroke: '#232329', strokeDasharray: '0', vertical: false } as const;

export function downloadCsv(name: string, rows: any[], cols: Array<[string, (r: any) => any]>) {
  const esc = (v: any) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const csv = [cols.map((c) => c[0]).join(','), ...rows.map((r) => cols.map((c) => esc(c[1](r))).join(','))].join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = name; a.click();
}
