import { useState } from 'react';
import api from '../../hooks/useApi';

const NEW_API = 'https://api-devmind-new.singhjitech.com/v1';

type Log = { text: string; kind?: 'ok' | 'err' };

// Copies every account from the current API (via this admin session) to the new server.
// Users keep their IDs and API keys, so the extension keeps working after the switch.
export default function AdminMigrate() {
  const [token, setToken] = useState('');
  const [running, setRunning] = useState(false);
  const [logs, setLogs] = useState<Log[]>([]);
  const log = (text: string, kind?: Log['kind']) => setLogs((l) => [...l, { text, kind }]);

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
        const r = await api.get('/admin/users', { params: { page } });
        const rows = r.data?.users || [];
        rows.forEach((u: any) => ids.push(u.id));
        if (!rows.length || ids.length >= Number(r.data?.total || 0)) break;
      }
      log(`Found ${ids.length} accounts on the current server.`);

      const users: any[] = [];
      const payments = new Map<string, any>();
      for (let i = 0; i < ids.length; i += 5) {
        const batch = await Promise.all(ids.slice(i, i + 5).map((id) => api.get(`/admin/users/${id}`).then((r) => r.data)));
        for (const d of batch) {
          users.push(d.user);
          for (const p of d.payments || []) if (p.payment_id) payments.set(p.payment_id, { ...p, user_id: d.user.id });
        }
        log(`Read ${Math.min(i + 5, ids.length)} / ${ids.length} accounts…`);
      }
      const ledger = await api.get('/admin/payments', { params: { limit: 200 } }).catch(() => null);
      for (const p of ledger?.data?.payments || []) if (p.payment_id && !payments.has(p.payment_id)) payments.set(p.payment_id, p);
      const tm = await api.get('/admin/team-memory').catch(() => null);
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
          so the extension keeps working after the switch. Safe to run more than once.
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
