import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../hooks/useApi';

const LIMITS: Record<string, number> = { free: 20, solo: 100, pro: 500, team: 2000 };
const VS_MARKETPLACE = 'https://marketplace.visualstudio.com/items?itemName=DevmindAi.devmind-ai';

type Activity = { recent: Array<{ id: number; action: string; model: string | null; status: string; request_ms: number; created_at: string }>; byAction: Array<{ action: string; cnt: number }> };

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

function ago(iso: string) {
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  return new Date(iso).toLocaleDateString();
}

const ACTION_LABEL: Record<string, string> = { agent: 'Agent request', chat: 'Chat', complete: 'Autocomplete', retrieve: 'Context search', explain: 'Explain', fix: 'Fix', refactor: 'Refactor', generate: 'Generate', 'generate-tests': 'Tests', scaffold: 'Scaffold' };

export default function Dashboard() {
  const [me, setMe] = useState<any>(null);
  const [quota, setQuota] = useState<{ used: number; remaining: number; plan: string } | null>(null);
  const [act, setAct] = useState<Activity | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/auth/me').then((r) => setMe(r.data)),
      api.get('/auth/validate').then((r) => setQuota(r.data)),
      api.get('/auth/activity').then((r) => setAct(r.data)).catch(() => setAct({ recent: [], byAction: [] })),
    ]).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="up-empty">Loading your workspace…</div>;

  const plan = (quota?.plan || me?.plan || 'free').toLowerCase();
  const limit = LIMITS[plan] ?? LIMITS.free;
  const used = quota?.used ?? 0;
  const pct = Math.min(100, Math.round((used / limit) * 100));
  const first = (me?.name || '').split(' ')[0] || 'there';
  const connected = (act?.recent?.length || 0) > 0;
  const usedAgent = (act?.byAction || []).some((a) => a.action === 'agent');
  const maxCnt = Math.max(1, ...(act?.byAction || []).map((a) => a.cnt));
  const weekTotal = (act?.byAction || []).reduce((n, a) => n + a.cnt, 0);

  return (
    <>
      <div className="up-head">
        <div>
          <h1>{greeting()}, {first}.</h1>
          <p>Your agent, usage and setup in one place.</p>
        </div>
        <div className="up-actions">
          <Link className="secondary-button" to="/api-key">Copy API key</Link>
          {plan === 'free' && <Link className="primary-button" to="/billing">Upgrade</Link>}
        </div>
      </div>

      <div className="up-hero">
        <div>
          <span className="up-pill">{plan.toUpperCase()} plan</span>
          <h2 style={{ marginTop: 12 }}>{connected ? 'Your agent is connected.' : 'Connect the extension to start.'}</h2>
          <p>
            {connected
              ? 'Open the DevMind sidebar in Agent mode and describe what to build or fix. Every change comes back as a diff you keep or undo, with a checkpoint on each message.'
              : 'Install DevMind in VS Code, Cursor or Windsurf, paste your API key, and ask the agent for your first change.'}
          </p>
          <div className="up-actions">
            {connected
              ? <a className="primary-button" href="vscode:extension/DevmindAi.devmind-ai">Open in VS Code</a>
              : <a className="primary-button" href={VS_MARKETPLACE} target="_blank" rel="noreferrer">Install extension</a>}
            <Link className="ghost-button" to="/ai-studio">Agent settings</Link>
          </div>
        </div>
        <div className="up-ring" style={{ ['--p' as any]: pct }} aria-label={`${used} of ${limit} requests used today`}>
          <div><b>{Math.max(0, limit - used)}</b><span>requests left today</span></div>
        </div>
      </div>

      <div className="up-grid c3" style={{ marginTop: 14 }}>
        <div className="up-card up-stat"><div className="k">Used today</div><div className="v">{used}<small>/ {limit}</small></div><div className="f">Resets on a rolling 24 hours</div></div>
        <div className="up-card up-stat"><div className="k">Last 7 days</div><div className="v">{weekTotal}</div><div className="f">Requests across all features</div></div>
        <div className="up-card up-stat"><div className="k">Member since</div><div className="v" style={{ fontSize: 22 }}>{me?.created_at ? new Date(me.created_at).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }) : '—'}</div><div className="f">{me?.email}</div></div>
      </div>

      <div className="up-grid main" style={{ marginTop: 14 }}>
        <div className="up-card">
          <div className="up-card-h"><div><h2>Recent activity</h2><div className="sub">Requests from your extension</div></div></div>
          {act?.recent?.length ? (
            <div className="up-list">
              {act.recent.slice(0, 10).map((r) => (
                <div className="up-row" key={r.id}>
                  <span className="t">{ACTION_LABEL[r.action] || r.action}</span>
                  <span className={`up-pill ${r.status === 'error' ? 'err' : 'ok'}`}>{r.status === 'error' ? 'failed' : 'ok'}</span>
                  <span className="m">{ago(r.created_at)}</span>
                </div>
              ))}
            </div>
          ) : <div className="up-empty">No requests yet. Your activity shows up here once the extension is connected.</div>}
        </div>

        <div className="up-grid" style={{ alignContent: 'start' }}>
          <div className="up-card">
            <div className="up-card-h"><div><h2>Get set up</h2><div className="sub">{[true, connected, usedAgent].filter(Boolean).length} of 3 done</div></div></div>
            <div className="up-checks">
              <div className="up-check done"><span className="ic">✓</span><div><b>Create your account</b><span>Your API key is ready.</span></div></div>
              <div className={`up-check${connected ? ' done' : ''}`}><span className="ic">{connected ? '✓' : '2'}</span><div><b>Connect the extension</b><span>Run “DevMind: Set API Key” and paste your <Link className="up-link-inline" to="/api-key">key</Link>.</span></div></div>
              <div className={`up-check${usedAgent ? ' done' : ''}`}><span className="ic">{usedAgent ? '✓' : '3'}</span><div><b>Run your first agent task</b><span>Switch the chat to Agent and ask for a change.</span></div></div>
            </div>
          </div>

          <div className="up-card">
            <div className="up-card-h"><h2>Last 7 days by feature</h2></div>
            {act?.byAction?.length ? (
              <div className="up-bars">
                {act.byAction.slice(0, 6).map((a) => (
                  <div className="b" key={a.action}>
                    <span>{ACTION_LABEL[a.action] || a.action}</span>
                    <div className="up-bar"><i style={{ width: `${(a.cnt / maxCnt) * 100}%` }} /></div>
                    <span>{a.cnt}</span>
                  </div>
                ))}
              </div>
            ) : <div className="up-empty">Nothing yet this week.</div>}
          </div>

          <div className="up-card">
            <div className="up-card-h"><h2>New in 2.5</h2></div>
            <div className="up-news">
              <div><span className="up-dot" /><p><b>Checkpoints.</b> <span>Restore files and chat to before any message.</span></p></div>
              <div><span className="up-dot" /><p><b>Inline diffs.</b> <span>Keep or undo changes right in the editor.</span></p></div>
              <div><span className="up-dot" /><p><b>Rules and memory.</b> <span>.devmind/rules.md plus what the agent learns.</span></p></div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
