import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Download, Search } from 'lucide-react';
import { Avatar, Badge, Card, Empty, ErrorBox, Meter, PageHead, PlanBadge, Seg, Skel, ago, date, downloadCsv, inr, num, rupees, useData } from '../ui';

type Status = 'all' | 'paid' | 'free' | 'expired' | 'banned' | 'admin';

export default function Users() {
  const [sp, setSp] = useSearchParams();
  const nav = useNavigate();
  const status = (sp.get('status') || 'all') as Status;
  const sort = sp.get('sort') || 'new';
  const page = Number(sp.get('page') || 1);
  const [q, setQ] = useState(sp.get('q') || '');
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); if (k !== 'page') n.delete('page'); setSp(n, { replace: true }); };
  useEffect(() => { const t = setTimeout(() => { if (q !== (sp.get('q') || '')) set('q', q.trim()); }, 300); return () => clearTimeout(t); }, [q]); // eslint-disable-line
  const url = `/admin/users?status=${status}&sort=${sort}&page=${page}&limit=25${sp.get('q') ? '&q=' + encodeURIComponent(sp.get('q')!) : ''}`;
  const { data: d, error, loading, reload } = useData<any>(url, 60000);
  const c = d?.counts || {};
  const pages = d ? Math.max(1, Math.ceil(d.total / d.limit)) : 1;
  const usdInr = 88;

  return <>
    <PageHead title="Users" sub="Search, filter and manage every DevMind account. Open a user to change their plan, block them or send them an email.">
      <button className="btn" disabled={!d?.users?.length} onClick={() => downloadCsv('devmind-users.csv', d.users, [['Name', (u) => u.name], ['Email', (u) => u.email], ['Plan', (u) => u.plan], ['Plan ends', (u) => u.plan_expires_at || ''], ['Requests 7d', (u) => u.requests_7d], ['Paid INR', (u) => Number(u.paid_paise) / 100], ['Joined', (u) => u.created_at], ['Last active', (u) => u.last_active || '']])}><Download />Export</button>
    </PageHead>
    <Card flush>
      <div className="toolbar">
        <Seg<Status> value={status} onChange={(v) => set('status', v === 'all' ? '' : v)} options={[['all', 'All', c.all], ['paid', 'Paid', c.paid], ['free', 'Free', c.free], ['expired', 'Expired', c.expired], ['banned', 'Blocked', c.banned], ['admin', 'Admins', c.admin]]} />
        <div className="sp" />
        <label className="search"><Search /><input className="inp" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search users" /></label>
        <select className="sel" value={sort} onChange={(e) => set('sort', e.target.value === 'new' ? '' : e.target.value)} aria-label="Sort users">
          <option value="new">Newest first</option><option value="active">Recently active</option><option value="requests">Most requests this week</option>
          <option value="spend">Highest AI cost</option><option value="paid">Paid the most</option><option value="old">Oldest first</option><option value="email">Email A–Z</option>
        </select>
      </div>
      {error && <div style={{ padding: 16 }}><ErrorBox text={error} retry={reload} /></div>}
      <div className="tbl-wrap"><table className="tbl cards"><thead><tr><th>User</th><th>Plan</th><th>Used today</th><th className="n">This week</th><th>AI cost this month</th><th className="n">Paid</th><th>Last active</th><th>Joined</th></tr></thead><tbody>
        {loading && !d ? Array.from({ length: 8 }).map((_, i) => <tr key={i}><td colSpan={8}><Skel h={30} /></td></tr>)
          : d?.users?.length ? d.users.map((u: any) => <tr key={u.id} className="click" onClick={() => nav(`/admin/users/${u.id}`)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && nav(`/admin/users/${u.id}`)}>
            <td className="wide"><div className="who"><Avatar name={u.name} email={u.email} /><div><b>{u.name || u.email.split('@')[0]} {u.is_admin && <Badge tone="acc">Admin</Badge>} {u.banned && <Badge tone="bad">Blocked</Badge>}</b><span>{u.email}</span></div></div></td>
            <td data-l="Plan"><PlanBadge plan={u.plan} expires={u.plan_expires_at} />{u.plan !== 'free' && u.plan_expires_at && <div className="dim" style={{ fontSize: 12, marginTop: 3 }}>ends {ago(u.plan_expires_at)}</div>}</td>
            <td data-l="Used today"><Meter value={u.requests_today} max={u.limit} /></td>
            <td data-l="This week" className="n">{num(u.requests_7d)}</td>
            <td data-l="AI cost"><Meter value={Number(u.spend_micro)} max={Number(u.budget_micro)} label={`${rupees(Number(u.spend_micro) / 1e6 * usdInr)} of ${rupees(Number(u.budget_micro) / 1e6 * usdInr)}`} /></td>
            <td data-l="Paid" className="n">{Number(u.paid_paise) ? inr(u.paid_paise) : <span className="dim">—</span>}</td>
            <td data-l="Last active" className="mut">{ago(u.last_active)}</td>
            <td data-l="Joined" className="mut hide-m">{date(u.created_at)}</td>
          </tr>) : <tr><td colSpan={8}><Empty title="No users match">Try another search or filter.</Empty></td></tr>}
      </tbody></table></div>
      {d && d.total > 0 && <div className="pager"><span>{num((page - 1) * d.limit + 1)}–{num(Math.min(page * d.limit, d.total))} of {num(d.total)}</span>
        <div style={{ display: 'flex', gap: 6 }}><button className="btn sm" disabled={page <= 1} onClick={() => set('page', String(page - 1))}>Previous</button><button className="btn sm" disabled={page >= pages} onClick={() => set('page', String(page + 1))}>Next</button></div></div>}
    </Card>
  </>;
}
