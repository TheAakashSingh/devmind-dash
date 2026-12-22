import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download, Search } from 'lucide-react';
import { AX, Badge, Card, ChartTip, Empty, ErrorBox, Kpi, PageHead, Seg, Skel, cap, compact, dateTime, downloadCsv, inr, money, num, rupees, useData } from '../ui';

const monthLabel = (m: string) => new Date(m + '-01').toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });

export default function Payments() {
  const [q, setQ] = useState(''); const [dq, setDq] = useState('');
  const [plan, setPlan] = useState(''); const [status, setStatus] = useState(''); const [days, setDays] = useState('0'); const [page, setPage] = useState(1);
  useEffect(() => { const t = setTimeout(() => { setDq(q.trim()); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);
  const url = `/admin/payments?page=${page}&limit=50&days=${days}${plan ? '&plan=' + plan : ''}${status ? '&status=' + status : ''}${dq ? '&q=' + encodeURIComponent(dq) : ''}`;
  const { data: d, error, loading, reload } = useData<any>(url, 60000);
  const monthly = (d?.monthly || []).map((m: any) => ({ ...m, label: monthLabel(m.month), rupees: Number(m.inr) / 100 }));
  const pages = d ? Math.max(1, Math.ceil(d.total.count / d.limit)) : 1;

  return <>
    <PageHead title="Payments" sub="Every Razorpay payment, newest first.">
      <button className="btn" disabled={!d?.payments?.length} onClick={() => downloadCsv('devmind-payments.csv', d.payments, [['Date', (p) => p.created_at], ['Email', (p) => p.email], ['Plan', (p) => p.plan], ['Amount', (p) => Number(p.amount) / 100], ['Currency', (p) => p.currency], ['Status', (p) => p.status], ['Payment ID', (p) => p.payment_id], ['Order ID', (p) => p.order_id]])}><Download />Export</button>
    </PageHead>
    <div className="kpis">
      <Kpi label="Collected (filtered)" value={d ? inr(d.total.inr) : '—'} sub={d && Number(d.total.usd) ? `+ $${(Number(d.total.usd) / 100).toFixed(2)}` : 'INR'} />
      <Kpi label="Payments (filtered)" value={d ? num(d.total.count) : '—'} />
      <Kpi label="This month" value={monthly.length ? rupees(monthly[monthly.length - 1].rupees) : '₹0'} sub={monthly.length ? `${num(monthly[monthly.length - 1].count)} payments` : ''} />
      <Kpi label="Plan prices" value={<span style={{ fontSize: 15, fontWeight: 500 }}>{d ? Object.entries(d.prices).map(([k, v]: any) => `${cap(k)} ${inr(v.inr)}`).join(' · ') : '—'}</span>} sub="Per month" />
    </div>
    <Card title="Revenue by month" sub="Last 12 months, INR">
      <div style={{ height: 200 }}><ResponsiveContainer><BarChart data={monthly} margin={{ left: -8, right: 6, top: 8 }}>
        <CartesianGrid stroke="#232329" vertical={false} /><XAxis dataKey="label" {...AX} /><YAxis {...AX} tickFormatter={(v) => '₹' + compact(v)} />
        <Tooltip content={<ChartTip fmt={(v: number) => rupees(v)} />} cursor={{ fill: 'rgba(255,255,255,.03)' }} /><Bar dataKey="rupees" name="Revenue" fill="#9b82ff" radius={[4, 4, 0, 0]} maxBarSize={48} />
      </BarChart></ResponsiveContainer></div>
    </Card>
    <Card flush>
      <div className="toolbar">
        <Seg value={days} onChange={(v) => { setDays(v); setPage(1); }} options={[['0', 'All time'], ['7', '7 days'], ['30', '30 days'], ['90', '90 days']]} />
        <select className="sel" value={plan} onChange={(e) => { setPlan(e.target.value); setPage(1); }} aria-label="Plan"><option value="">All plans</option><option value="solo">Solo</option><option value="pro">Pro</option><option value="team">Team</option></select>
        <select className="sel" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Status"><option value="">Any status</option><option value="completed">Completed</option><option value="failed">Failed</option><option value="refunded">Refunded</option></select>
        <div className="sp" />
        <label className="search"><Search /><input className="inp" placeholder="Email, payment or order ID" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search payments" /></label>
      </div>
      {error && <div style={{ padding: 16 }}><ErrorBox text={error} retry={reload} /></div>}
      <div className="tbl-wrap"><table className="tbl cards"><thead><tr><th>Date</th><th>Customer</th><th>Plan</th><th className="n">Amount</th><th>Status</th><th>Payment ID</th></tr></thead><tbody>
        {loading && !d ? Array.from({ length: 6 }).map((_, i) => <tr key={i}><td colSpan={6}><Skel h={24} /></td></tr>)
          : d?.payments?.length ? d.payments.map((p: any) => <tr key={p.id}>
            <td data-l="Date" className="mut">{dateTime(p.created_at)}</td>
            <td className="wide">{p.user_id ? <Link to={`/admin/users/${p.user_id}`}><b style={{ fontWeight: 500 }}>{p.name || p.email}</b><div className="dim" style={{ fontSize: 12.5 }}>{p.email}</div></Link> : <span className="dim">Deleted user</span>}</td>
            <td data-l="Plan">{cap(p.plan)}</td>
            <td data-l="Amount" className="n" style={{ fontWeight: 600 }}>{money(p.amount, p.currency)}</td>
            <td data-l="Status"><Badge tone={p.status === 'completed' ? 'ok' : p.status === 'refunded' ? 'warn' : 'bad'}>{cap(p.status)}</Badge></td>
            <td data-l="Payment ID" className="mono mut">{p.payment_id}</td>
          </tr>) : <tr><td colSpan={6}><Empty title="No payments match" /></td></tr>}
      </tbody></table></div>
      {d && d.total.count > d.limit && <div className="pager"><span>Page {page} of {pages}</span><div style={{ display: 'flex', gap: 6 }}><button className="btn sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><button className="btn sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button></div></div>}
    </Card>
  </>;
}
