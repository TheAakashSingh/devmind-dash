import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Blocks, BookOpen, Bot, Brain, Download, Keyboard } from 'lucide-react';
import api from '../hooks/useApi';
import { VS_MARKETPLACE } from '../components/Layout';

const LIMITS: Record<string, number> = { free: 20, solo: 100, pro: 500, team: 2000 };
type Day = { day: string; total: number; agent: number; tab: number };
type Activity = { recent: Array<{ id: number; action: string; status: string; created_at: string }>; byAction: Array<{ action: string; cnt: number }>; daily?: Day[] };
const LABEL: Record<string, string> = { agent: 'Agent request', chat: 'Chat', complete: 'Tab completion', retrieve: 'Context search', explain: 'Explain', fix: 'Fix', refactor: 'Refactor', generate: 'Generate', 'generate-tests': 'Tests', scaffold: 'Scaffold' };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function ago(s: string) {
  const sec = Math.max(1, Math.round((Date.now() - new Date(s).getTime()) / 1000));
  if (sec < 60) return `${sec}s ago`; if (sec < 3600) return `${Math.round(sec / 60)}m ago`;
  if (sec < 86400) return `${Math.round(sec / 3600)}h ago`; return new Date(s).toLocaleDateString();
}

function Heatmap({ daily }: { daily: Day[] }) {
  const [kind, setKind] = useState<'total' | 'tab' | 'agent'>('total');
  const data = useMemo(() => {
    const byDay = new Map(daily.map((d) => [d.day, d]));
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const start = new Date(today); start.setDate(start.getDate() - 364 - start.getDay());
    const cells: Array<{ day: string; n: number; date: Date }> = [];
    for (const d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) {
      const key = iso(d); const row = byDay.get(key);
      cells.push({ day: key, n: row ? row[kind] : 0, date: new Date(d) });
    }
    const max = Math.max(1, ...cells.map((c) => c.n));
    const level = (n: number) => (n === 0 ? 0 : n <= max * 0.25 ? 1 : n <= max * 0.5 ? 2 : n <= max * 0.75 ? 3 : 4);
    const weeks = Math.ceil(cells.length / 7);
    const months: Array<{ col: number; label: string }> = [];
    let last = -1;
    for (let w = 0; w < weeks; w++) { const c = cells[w * 7]; if (c && c.date.getMonth() !== last) { last = c.date.getMonth(); months.push({ col: w, label: MONTHS[last] }); } }
    const total = cells.reduce((s, c) => s + c.n, 0);
    const monthTotals = new Map<string, number>();
    cells.forEach((c) => { const k = c.date.toLocaleString(undefined, { month: 'long', year: 'numeric' }); monthTotals.set(k, (monthTotals.get(k) || 0) + c.n); });
    const topMonth = [...monthTotals.entries()].sort((a, b) => b[1] - a[1])[0];
    const topDay = [...cells].sort((a, b) => b.n - a.n)[0];
    let longest = 0, run = 0;
    for (const c of cells) { run = c.n > 0 ? run + 1 : 0; longest = Math.max(longest, run); }
    let current = 0;
    for (let i = cells.length - 1; i >= 0 && cells[i].n > 0; i--) current++;
    return { cells: cells.map((c) => ({ ...c, l: level(c.n) })), weeks, months, total, topMonth, topDay, longest, current };
  }, [daily, kind]);

  return (
    <div className="card">
      <div className="hm-head">
        <div><div className="k">AI requests in the last year</div><div className="v">{data.total.toLocaleString()}</div></div>
        <div className="seg" role="group" aria-label="Filter activity">
          {(['total', 'tab', 'agent'] as const).map((k) => <button key={k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>{k === 'total' ? 'All' : k === 'tab' ? 'Tab' : 'Agent'}</button>)}
        </div>
      </div>
      <div className="hm">
        <div className="hm-months">{Array.from({ length: data.weeks }, (_, w) => <span key={w}>{data.months.find((m) => m.col === w)?.label || ''}</span>)}</div>
        <div className="hm-grid">{data.cells.map((c) => <i key={c.day} className={c.l ? `l${c.l}` : ''} title={`${c.n} on ${c.date.toDateString()}`} />)}</div>
      </div>
      <div className="hm-stats">
        <div><div className="k">Most active month</div><div className="v">{data.topMonth && data.topMonth[1] > 0 ? data.topMonth[0].split(' ')[0] : '—'}</div></div>
        <div><div className="k">Most active day</div><div className="v">{data.topDay && data.topDay.n > 0 ? data.topDay.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}</div></div>
        <div><div className="k">Longest streak</div><div className="v">{data.longest} day{data.longest === 1 ? '' : 's'}</div></div>
        <div><div className="k">Current streak</div><div className="v">{data.current} day{data.current === 1 ? '' : 's'}</div></div>
      </div>
      <div className="hm-legend">Less <i style={{ background: '#2e2e2e' }} /><i style={{ background: '#1e3a6b' }} /><i style={{ background: '#22509a' }} /><i style={{ background: '#2f6fd6' }} /><i style={{ background: '#4b8cf7' }} /> More</div>
    </div>
  );
}

export default function Dashboard() {
  const [me, setMe] = useState<any>(null);
  const [quota, setQuota] = useState<{ used: number; plan: string } | null>(null);
  const [act, setAct] = useState<Activity>({ recent: [], byAction: [], daily: [] });
  const [lastPay, setLastPay] = useState<any>(null);

  useEffect(() => {
    api.get('/auth/me').then((r) => setMe(r.data)).catch(() => undefined);
    api.get('/auth/validate').then((r) => setQuota(r.data)).catch(() => undefined);
    api.get('/auth/activity').then((r) => setAct({ daily: [], ...r.data })).catch(() => undefined);
    api.get('/billing/history').then((r) => setLastPay((r.data || [])[0] || null)).catch(() => undefined);
  }, []);

  const plan = (quota?.plan || me?.plan || 'free').toLowerCase();
  const limit = LIMITS[plan] ?? LIMITS.free;
  const used = quota?.used ?? 0;
  const pct = Math.min(100, Math.round((used / limit) * 100));
  const first = (me?.name || '').split(' ')[0] || 'there';
  const connected = act.recent.length > 0;
  const renews = lastPay ? new Date(new Date(lastPay.created_at).getTime() + 30 * 86400000) : null;
  const week = act.byAction.reduce((n, a) => n + a.cnt, 0);

  return (
    <>
      <h1 className="ws-title">Welcome, {first}.</h1>

      <div className="ws-grid g2">
        <div className="card">
          <div className="card-h">
            <div className="t"><b>{plan.replace(/^./, (c: string) => c.toUpperCase())}</b>{renews && plan !== 'free' && <span>Renews {renews.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span>}</div>
            <Link to="/billing" className="pill-btn">{plan === 'free' ? 'Upgrade' : 'Manage'}</Link>
          </div>
          <div className="row-sb" style={{ marginTop: 14 }}><div className="big" style={{ margin: 0 }}>{pct}% <small>used</small></div><span className="meta">Resets on a rolling 24 hours</span></div>
          <div className={`prog${pct >= 100 ? ' full' : pct >= 80 ? ' warn' : ''}`}><i style={{ width: `${pct}%` }} /></div>
          <div className="legend"><i />{used} of {limit} requests today</div>
        </div>
        <div className="card">
          <div className="card-h">
            <div className="t"><b>Editor</b><span>{connected ? 'Connected' : 'Not connected yet'}</span></div>
            {connected ? <a className="pill-btn dark" href="vscode:extension/singhji-tech.devmind-agent">Open VS Code</a> : <a className="pill-btn" href={VS_MARKETPLACE} target="_blank" rel="noreferrer">Install</a>}
          </div>
          <div className="big">{week}<small> requests this week</small></div>
          <div className="meta" style={{ marginTop: 10 }}>{connected ? `Last request ${ago(act.recent[0].created_at)}.` : 'Install DevMind, click Sign in in the sidebar, and you’re connected. No keys to copy.'}</div>
        </div>
      </div>

      <div className="ws-grid g4">
        <Link className="tile" to="/agent"><Bot className="ic" size={20} /><b>DevMind Agent</b><span>Multi-file edits, inline diffs and checkpoints.</span><ArrowUpRight className="arr" size={16} /></Link>
        <Link className="tile" to="/editor"><Keyboard className="ic" size={20} /><b>Tab completions</b><span>Suggestions as you type, from your codebase.</span><ArrowUpRight className="arr" size={16} /></Link>
        <Link className="tile" to="/agent"><Brain className="ic" size={20} /><b>Rules & memory</b><span>Teach DevMind how your team works.</span><ArrowUpRight className="arr" size={16} /></Link>
        <a className="tile" href="/home#features"><BookOpen className="ic" size={20} /><b>Guides</b><span>What the agent can do and how to use it.</span><ArrowUpRight className="arr" size={16} /></a>
      </div>

      <div className="banner">
        <div className="ic">{connected ? <Blocks size={18} /> : <Download size={18} />}</div>
        <div className="sp">
          <b>{connected ? 'Use DevMind in Cursor and Windsurf too' : 'Connect your editor in one click'}</b>
          <span>{connected ? 'Install from Open VSX and sign in. Your plan and memory follow you.' : 'Install the extension, click Sign in, and your browser sends you straight back, connected.'}</span>
        </div>
        <Link className="pill-btn dark" to="/editor">{connected ? 'See editors' : 'Set up'}</Link>
      </div>

      <Heatmap daily={act.daily || []} />

      <div className="card">
        <div className="card-h"><div className="t"><b>Recent activity</b></div></div>
        {act.recent.length ? (
          <div className="list">
            {act.recent.slice(0, 8).map((r) => (
              <div className="li" key={r.id}><span>{LABEL[r.action] || r.action}</span><span className={`tag ${r.status === 'error' ? 'err' : 'ok'}`}>{r.status === 'error' ? 'Failed' : 'Done'}</span><span className="m">{ago(r.created_at)}</span></div>
            ))}
          </div>
        ) : <div className="empty">Your requests appear here once you sign in from the extension.</div>}
      </div>
    </>
  );
}
