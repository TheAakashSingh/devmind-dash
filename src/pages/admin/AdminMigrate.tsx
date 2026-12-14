import { useState } from 'react';
import api from '../../hooks/useApi';

const NEW_API = 'https://api-devmind-new.singhjitech.com/v1';

type Log = { text: string; kind?: 'ok' | 'err' };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Copies every account from the current API (via this admin session) to the new server.
// Users keep their IDs and API keys, so the extension keeps working after the switch.
export default function AdminMigrate() {
  const [token, setToken] = useState('');
  const [running, setRunning] = useState(false);
  const [logs, setLogs] = useState<Log[]>([]);
  const log = (text: string, kind?: Log['kind']) => setLogs((l) => [...l, { text, kind }]);

  // The old server allows 60 requests a minute per IP, so reads are paced and
  // a 429 waits for the window to reset instead of failing the whole copy.
  let lastCall = 0;
  async function oldGet(url: string, params?: Record<string, unknown>) {
    for (let attempt = 0; attempt < 8; attempt++) {
      const wait = lastCall + 1100 - Date.now();
      if (wait > 0) await sleep(wait);
      lastCall = Date.now();
      try {
        return await api.get(url, { params });
      } catch (e: any) {
        if (e?.response?.status !== 429) throw e;
        const retry = Number(e.response.headers?.['retry-after']) || 60;
        log(`Old server asked us to slow down. Waiting ${retry}s, then continuing…`);
        await sleep((retry + 2) * 1000);
      }
    }
    throw new Error('The old server kept refusing requests. Try again in a few minutes.');
  }

  async function run() {
    setRunning(true);
    setLogs([]);
    try {
      const check = await fetch(`${NEW_API}/migrate/status`, { headers: { 'x-migration-token': token.trim() } });
      if (!check.ok) throw new Error('The new server rejected the migration token.');
      const before = await check.json();
      log(`New server reachable (${before.users} users there now).`, 'ok');

      const ids: string[] = [];
      for (let page = 1; page < 500; page++) {
        const r = await oldGet('/admin/users', { page });
        const rows = r.data?.users || [];
        rows.forEach((u: any) => ids.push(u.id));
        if (!rows.length || ids.length >= Number(r.data?.total || 0)) break;
      }
      log(`Found ${ids.length} accounts on the current server.`);

      const users: any[] = [];
      const payments = new Map<string, any>();
      log(`Reading accounts (about ${Math.ceil(ids.length * 1.1 / 60)} min for ${ids.length} accounts)…`);
      for (let i = 0; i < ids.length; i++) {
        const d = (await oldGet(`/admin/users/${ids[i]}`)).data;
        users.push(d.user);
        for (const p of d.payments || []) if (p.payment_id) payments.set(p.payment_id, { ...p, user_id: d.user.id });
        if ((i + 1) % 25 === 0 || i === ids.length - 1) log(`Read ${i + 1} / ${ids.length} accounts…`);
      }
      const ledger = await oldGet('/admin/payments', { limit: 200 }).catch(() => null);
      for (const p of ledger?.data?.payments || []) if (p.payment_id && !payments.has(p.payment_id)) payments.set(p.payment_id, p);
      const tm = await oldGet('/admin/team-memory').catch(() => null);
      const teamMemory = tm?.data?.items || [];
      log(`Collected ${payments.size} payments and ${teamMemory.length} team policies.`);

      let totals = { users: 0, payments: 0, teamMemory: 0 };
      for (let i = 0; i < Math.max(users.length, 1); i += 200) {
        const body = {
          users: users.slice(i, i + 200),
          payments: i === 0 ? [...payments.values()] : [],
          teamMemory: i === 0 ? teamMemory : [],
        };
        const r = await fetch(`${NEW_API}/migrate/import`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-migration-token': token.trim() },
          body: JSON.stringify(body),
        });
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || `Import failed (${r.status})`);
        totals = { users: totals.users + j.imported.users, payments: totals.payments + j.imported.payments, teamMemory: totals.teamMemory + j.imported.teamMemory };
        if (j.imported.skipped?.length) log(`Skipped incomplete records: ${j.imported.skipped.join(', ')}`, 'err');
      }
      const after = await fetch(`${NEW_API}/migrate/status`, { headers: { 'x-migration-token': token.trim() } }).then((r) => r.json());
      log(`Done. Copied ${totals.users} accounts, ${totals.payments} new payments, ${totals.teamMemory} policies. New server now has ${after.users} users and ${after.payments} payments.`, 'ok');
    } catch (e: any) {
      log(e?.message || 'Migration failed.', 'err');
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="stack">
      <div className="admin-page-head">
        <h2>Move to new server</h2>
        <p className="muted">
          Copies every account, plan, payment and team policy to the new server. Users keep their API keys,
          so the extension keeps working after the switch. Safe to run more than once. Keep this page open until you see Done.
        </p>
      </div>
      <div className="panel stack">
        <div className="field">
          <label htmlFor="mig-token">Migration token</label>
          <input id="mig-token" type="text" value={token} onChange={(e) => setToken(e.target.value)} placeholder="Paste the token from your CTO" autoComplete="off" />
        </div>
        <div className="split-actions">
          <button className="primary-button" disabled={running || token.trim().length < 24} onClick={run}>
            {running ? 'Copying…' : 'Copy everything to the new server'}
          </button>
        </div>
        {logs.length > 0 && (
          <div className="code-card" style={{ padding: 14, fontSize: 13, lineHeight: 1.7 }}>
            {logs.map((l, i) => (
              <div key={i} className={l.kind === 'ok' ? 'success-text' : l.kind === 'err' ? 'error-text' : 'muted'}>{l.text}</div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
