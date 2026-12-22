import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowLeft, Ban, CalendarPlus, Copy, KeyRound, Mail, RotateCcw, Shield, Trash2, WalletCards } from 'lucide-react';
import api from '../../hooks/useApi';
import { AX, Avatar, Badge, Card, ChartTip, Empty, ErrorBox, Kpi, Loading, Meter, Modal, PlanBadge, Seg, ago, cap, date, dateTime, dayLabel, errMsg, money, num, rupees, useData, useToast } from '../ui';

type Dialog = null | 'plan' | 'email' | 'delete' | 'key' | 'ban' | 'admin' | 'reset';

export default function UserDetail({ meId }: { meId: string }) {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const { data: d, error, loading, reload } = useData<any>(`/admin/users/${id}`, 30000);
  const [dlg, setDlg] = useState<Dialog>(null);
  const [busy, setBusy] = useState(false);
  const [plan, setPlan] = useState('pro'); const [days, setDays] = useState('30');
  const [subject, setSubject] = useState(''); const [body, setBody] = useState('');
  const [confirm, setConfirm] = useState('');

  if (loading && !d) return <Loading />;
  if (error && !d) return <><Link className="back" to="/admin/users"><ArrowLeft />All users</Link><ErrorBox text={error} retry={reload} /></>;
  const u = d.user; const s = d.summary; const self = u.id === meId;
  const spendNow = Number(d.spend.find((x: any) => x.month === new Date().toISOString().slice(0, 7))?.micro_usd || 0);
  const toInr = (micro: number) => micro / 1e6 * d.usdInr;
  const paid = d.payments.filter((p: any) => p.status === 'completed' && p.currency === 'INR').reduce((a: number, p: any) => a + Number(p.amount), 0);
  const daily = d.daily.map((r: any) => ({ ...r, label: dayLabel(r.day) }));

  const run = async (fn: () => Promise<any>, ok: string) => {
    setBusy(true);
    try { await fn(); toast(ok); setDlg(null); reload(); } catch (e) { toast(errMsg(e), true); } finally { setBusy(false); }
  };
  const open = (x: Dialog) => { if (x === 'plan') { setPlan(u.plan === 'free' ? 'pro' : u.plan); setDays('30'); } if (x === 'email') { setSubject(''); setBody(''); } if (x === 'delete') setConfirm(''); setDlg(x); };

  return <>
    <Link className="back" to="/admin/users"><ArrowLeft />All users</Link>
    <div className="adm-head">
      <div className="prof"><Avatar name={u.name} email={u.email} lg /><div>
        <h1>{u.name || u.email.split('@')[0]}</h1>
        <div className="em">{u.email} <button className="btn ghost sm" onClick={() => { navigator.clipboard.writeText(u.email); toast('Email copied'); }} aria-label="Copy email"><Copy /></button></div>
        <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}><PlanBadge plan={u.plan} expires={u.plan_expires_at} />{u.is_admin && <Badge tone="acc">Admin</Badge>}{u.banned && <Badge tone="bad">Blocked</Badge>}{u.email_verified_at && <Badge>Verified</Badge>}</div>
      </div></div>
      <div className="acts">
        <button className="btn pri" onClick={() => open('plan')}><WalletCards />Change plan</button>
        {u.plan !== 'free' && <button className="btn" disabled={busy} onClick={() => run(() => api.post(`/admin/users/${id}/extend`, { days: 30 }), 'Added 30 days')}><CalendarPlus />Add 30 days</button>}
        <button className="btn" onClick={() => open('email')}><Mail />Email</button>
        <button className="btn" onClick={() => open('reset')}><RotateCcw />Reset today</button>
        <button className="btn" onClick={() => open('key')}><KeyRound />New API key</button>
        {!self && <button className="btn" onClick={() => open('admin')}><Shield />{u.is_admin ? 'Remove admin' : 'Make admin'}</button>}
        {!self && <button className="btn bad" onClick={() => open('ban')}><Ban />{u.banned ? 'Unblock' : 'Block'}</button>}
        {!self && <button className="btn bad" onClick={() => open('delete')} aria-label="Delete user"><Trash2 /></button>}
      </div>
    </div>
    {u.banned && <div className="banner warning">This account is blocked. DevMind refuses all its requests until you unblock it.</div>}

    <div className="kpis">
      <Kpi label="Used today" value={<>{num(s.today)}<span className="dim" style={{ fontSize: 15, fontWeight: 500 }}> / {num(d.limits.daily)}</span></>} sub={<Meter value={s.today} max={d.limits.daily} label=" " />} />
      <Kpi label="Requests this week" value={num(s.week)} sub={`${num(s.total)} all time`} />
      <Kpi label="AI cost this month" value={rupees(toInr(spendNow))} sub={`Budget ${rupees(toInr(d.limits.budget_micro))}`} />
      <Kpi label="Total paid" value={paid ? '₹' + (paid / 100).toLocaleString('en-IN') : '₹0'} sub={`${num(d.payments.length)} payment${d.payments.length === 1 ? '' : 's'}`} />
      <Kpi label="Failed requests" value={num(s.errors)} sub={s.total ? `${((s.errors / s.total) * 100).toFixed(1)}% of all` : '—'} />
      <Kpi label="Last active" value={<span style={{ fontSize: 20 }}>{ago(s.last_active)}</span>} sub={u.last_login_at ? `Signed in ${ago(u.last_login_at)}` : "No sign-in recorded"} />
    </div>

    <div className="g g-main">
      <Card title="Requests" sub="Last 30 days">
        <div style={{ height: 220 }}><ResponsiveContainer><AreaChart data={daily} margin={{ left: -24, right: 6, top: 8 }}>
          <defs><linearGradient id="ud" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4b8cf7" stopOpacity={.3} /><stop offset="1" stopColor="#4b8cf7" stopOpacity={0} /></linearGradient></defs>
          <CartesianGrid stroke="#232329" vertical={false} /><XAxis dataKey="label" {...AX} interval={5} /><YAxis {...AX} allowDecimals={false} />
          <Tooltip content={<ChartTip />} /><Area type="monotone" dataKey="requests" name="Requests" stroke="#4b8cf7" strokeWidth={2} fill="url(#ud)" />
        </AreaChart></ResponsiveContainer></div>
      </Card>
      <Card title="Account">
        <div className="kv">
          <span>Plan</span><b>{cap(u.plan)}</b>
          <span>Plan ends</span><b>{u.plan === 'free' ? 'Never (free)' : u.plan_expires_at ? `${date(u.plan_expires_at)} (${ago(u.plan_expires_at)})` : 'No end date'}</b>
          <span>Joined</span><b>{date(u.created_at)}</b>
          <span>Last sign-in</span><b>{dateTime(u.last_login_at)}</b>
          <span>Last IP</span><b className="mono">{u.ip_address || '—'}</b>
          <span>API key</span><b className="mono">{u.api_key_hint}</b>
          <span>Tokens used</span><b>{num(s.tokens_in)} in · {num(s.tokens_out)} out</b>
          <span>User ID</span><b className="mono">{u.id}</b>
        </div>
        {d.actions.length > 0 && <><div className="mut" style={{ fontSize: 12.5, margin: '16px 0 4px' }}>Features used, last 30 days</div>
          {d.actions.map((a: any) => <div className="hbar" key={a.action}><span>{cap(a.action)}</span><div className="bar"><i style={{ width: `${Math.max(3, (a.count / d.actions[0].count) * 100)}%` }} /></div><span className="v">{num(a.count)}</span></div>)}</>}
      </Card>
    </div>

    <div className="g g2">
      <Card title="Payments" flush>
        <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Date</th><th>Plan</th><th className="n">Amount</th><th>Status</th><th>Payment ID</th></tr></thead><tbody>
          {d.payments.length ? d.payments.map((p: any) => <tr key={p.id}><td className="mut">{date(p.created_at)}</td><td>{cap(p.plan)}</td><td className="n">{money(p.amount, p.currency)}</td><td><Badge tone={p.status === 'completed' ? 'ok' : 'warn'}>{cap(p.status)}</Badge></td><td className="mono mut">{p.payment_id}</td></tr>)
            : <tr><td colSpan={5}><Empty title="No payments" /></td></tr>}
        </tbody></table></div>
      </Card>
      <Card title="Recent requests" flush>
        <div className="tbl-wrap" style={{ maxHeight: 360 }}><table className="tbl"><thead><tr><th>When</th><th>Feature</th><th className="n">Time</th><th>Result</th></tr></thead><tbody>
          {d.recent.length ? d.recent.map((r: any) => <tr key={r.id}><td className="mut">{ago(r.created_at)}</td><td>{cap(String(r.action).split(':')[0])}{String(r.action).endsWith(':reset') && <span className="dim"> (reset)</span>}</td><td className="n">{r.request_ms ? (r.request_ms / 1000).toFixed(1) + 's' : '—'}</td><td>{r.status === 'error' ? <Badge tone="bad">{(r.error_message || 'Failed').slice(0, 40)}</Badge> : <Badge tone="ok">OK</Badge>}</td></tr>)
            : <tr><td colSpan={4}><Empty title="No requests yet" /></td></tr>}
        </tbody></table></div>
      </Card>
    </div>

    <Modal open={dlg === 'plan'} title="Change plan" sub="Takes effect right away. Use this for refunds, trials or manual payments." onClose={() => setDlg(null)}
      footer={<><button className="btn" onClick={() => setDlg(null)}>Cancel</button><button className="btn pri" disabled={busy} onClick={() => run(() => api.patch(`/admin/users/${id}/plan`, { plan, days: Number(days) }), `Plan set to ${cap(plan)}`)}>Save plan</button></>}>
      <div className="field"><label>Plan</label><Seg value={plan} onChange={setPlan} options={[['free', 'Free'], ['solo', 'Solo'], ['pro', 'Pro'], ['team', 'Team']]} /></div>
      {plan !== 'free' && <div className="field"><label htmlFor="pd">Active for</label><div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input id="pd" className="inp" type="number" min={1} max={3650} value={days} onChange={(e) => setDays(e.target.value)} style={{ width: 110 }} /><span className="mut">days from today</span></div>
        <div style={{ display: 'flex', gap: 6 }}>{['7', '30', '90', '365'].map((x) => <button key={x} className="btn sm" onClick={() => setDays(x)}>{x === '365' ? '1 year' : x + ' days'}</button>)}</div></div>}
      {plan === 'free' && <p className="mut" style={{ margin: 0 }}>The user drops to 20 requests a day right away.</p>}
    </Modal>

    <Modal open={dlg === 'email'} title={`Email ${u.name || u.email}`} sub={`Sent from DevMind to ${u.email}.`} onClose={() => setDlg(null)}
      footer={<><button className="btn" onClick={() => setDlg(null)}>Cancel</button><button className="btn pri" disabled={busy || !subject.trim() || !body.trim()} onClick={() => run(() => api.post(`/admin/users/${id}/email`, { subject, body }), 'Email sent')}>Send email</button></>}>
      <div className="field"><label htmlFor="es">Subject</label><input id="es" className="inp" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={150} /></div>
      <div className="field"><label htmlFor="eb">Message</label><textarea id="eb" className="ta" rows={7} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Leave a blank line between paragraphs." /></div>
    </Modal>

    <Modal open={dlg === 'reset'} title="Reset today's usage?" sub={`Gives ${u.name || u.email} back today's ${num(s.today)} requests. Their history is kept.`} onClose={() => setDlg(null)}
      footer={<><button className="btn" onClick={() => setDlg(null)}>Cancel</button><button className="btn pri" disabled={busy} onClick={() => run(() => api.post(`/admin/users/${id}/reset-today`), "Today's usage reset")}>Reset usage</button></>} />

    <Modal open={dlg === 'key'} title="Give this user a new API key?" sub="Their current key stops working right away. They sign in again in VS Code to get the new one." onClose={() => setDlg(null)}
      footer={<><button className="btn" onClick={() => setDlg(null)}>Cancel</button><button className="btn pri" disabled={busy} onClick={() => run(() => api.post(`/admin/users/${id}/rotate-key`), 'New API key created')}>Create new key</button></>} />

    <Modal open={dlg === 'admin'} title={u.is_admin ? 'Remove admin access?' : 'Make this user an admin?'} sub={u.is_admin ? 'They lose access to this console right away.' : 'Admins can see every user and payment, change plans and email users.'} onClose={() => setDlg(null)}
      footer={<><button className="btn" onClick={() => setDlg(null)}>Cancel</button><button className="btn pri" disabled={busy} onClick={() => run(() => api.patch(`/admin/users/${id}/admin`, { isAdmin: !u.is_admin }), u.is_admin ? 'Admin access removed' : 'Admin access given')}>{u.is_admin ? 'Remove admin' : 'Make admin'}</button></>} />

    <Modal open={dlg === 'ban'} title={u.banned ? 'Unblock this account?' : 'Block this account?'} sub={u.banned ? 'They can use DevMind again right away.' : 'DevMind refuses every request from this account until you unblock it. Their data is kept.'} onClose={() => setDlg(null)}
      footer={<><button className="btn" onClick={() => setDlg(null)}>Cancel</button><button className={`btn ${u.banned ? 'pri' : 'bad'}`} disabled={busy} onClick={() => run(() => api.patch(`/admin/users/${id}/ban`, { banned: !u.banned }), u.banned ? 'Account unblocked' : 'Account blocked')}>{u.banned ? 'Unblock' : 'Block account'}</button></>} />

    <Modal open={dlg === 'delete'} title="Delete this account?" sub="This permanently removes the user, their usage history and settings. It can't be undone. Accounts with payments can only be blocked." onClose={() => setDlg(null)}
      footer={<><button className="btn" onClick={() => setDlg(null)}>Cancel</button><button className="btn bad" disabled={busy || confirm.toLowerCase() !== u.email.toLowerCase()} onClick={() => run(async () => { await api.delete(`/admin/users/${id}`, { data: { confirm } }); nav('/admin/users'); }, 'Account deleted')}>Delete permanently</button></>}>
      <div className="field"><label htmlFor="dc">Type <b style={{ color: 'var(--a-text)' }}>{u.email}</b> to confirm</label><input id="dc" className="inp" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" /></div>
    </Modal>
  </>;
}
