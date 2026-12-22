import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AX, Avatar, Card, ChartTip, Empty, ErrorBox, Kpi, Loading, Meter, PageHead, cap, compact, num, rupees, useData } from '../ui';

export default function AiCosts() {
  const { data: d, error, loading, reload } = useData<any>('/admin/ai-costs', 60000);
  if (loading && !d) return <Loading />;
  if (error && !d) return <ErrorBox text={error} retry={reload} />;
  const toInr = (micro: any) => Number(micro) / 1e6 * d.usdInr;
  const cur = d.byMonth.find((m: any) => m.month === d.month) || { micro: 0, users: 0 };
  const spend = toInr(cur.micro); const rev = d.revenueMonthPaise / 100;
  const margin = rev > 0 ? Math.round(((rev - spend) / rev) * 100) : null;
  const months = d.byMonth.map((m: any) => ({ label: new Date(m.month + '-01').toLocaleDateString('en-IN', { month: 'short' }), rupees: Math.round(toInr(m.micro)), users: m.users }));
  const tokens = d.models.reduce((s: number, m: any) => s + Number(m.tokens_in) + Number(m.tokens_out), 0);

  return <>
    <PageHead title="AI costs" sub={`What DeepSeek costs us, per user and per plan. Converted at ₹${d.usdInr} to the dollar.`} />
    <div className="kpis">
      <Kpi label="AI cost this month" value={rupees(spend)} sub={`$${(Number(cur.micro) / 1e6).toFixed(2)} · ${num(cur.users)} users`} />
      <Kpi label="Revenue this month" value={rupees(rev)} sub="Payments received" />
      <Kpi label="Gross margin" value={margin === null ? '—' : `${margin}%`} sub={margin === null ? 'No revenue yet this month' : rev - spend >= 0 ? `${rupees(rev - spend)} left after AI` : 'AI costs more than revenue'} />
      <Kpi label="Average per active user" value={rupees(cur.users ? spend / cur.users : 0)} sub={`${compact(tokens)} tokens this month`} />
    </div>
    <div className="g g-main">
      <Card title="AI cost by month" sub="INR">
        <div style={{ height: 220 }}><ResponsiveContainer><BarChart data={months} margin={{ left: -8, right: 6, top: 8 }}>
          <CartesianGrid stroke="#232329" vertical={false} /><XAxis dataKey="label" {...AX} /><YAxis {...AX} tickFormatter={(v) => '₹' + compact(v)} />
          <Tooltip content={<ChartTip fmt={(v: number) => rupees(v)} />} cursor={{ fill: 'rgba(255,255,255,.03)' }} /><Bar dataKey="rupees" name="AI cost" fill="#4b8cf7" radius={[4, 4, 0, 0]} maxBarSize={48} />
        </BarChart></ResponsiveContainer></div>
      </Card>
      <Card title="By plan" sub="This month">
        {d.byPlan.length ? d.byPlan.map((p: any) => { const b = d.budgets[p.plan] ?? d.budgets.free; const avg = Number(p.micro) / Math.max(1, p.users);
          return <div key={p.plan} style={{ padding: '8px 0', borderTop: '1px solid var(--a-line)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}><b style={{ fontWeight: 500 }}>{cap(p.plan)} <span className="dim" style={{ fontWeight: 400 }}>· {num(p.users)} users</span></b><span className="num">{rupees(toInr(p.micro))}</span></div>
            <Meter value={avg} max={b} label={`Average ${rupees(toInr(avg))} of ${rupees(toInr(b))} budget each`} /></div>; })
          : <Empty title="No AI usage this month" />}
      </Card>
    </div>
    <div className="g g2">
      <Card title="Highest cost this month" flush>
        <div className="list">{d.top.length ? d.top.map((u: any) => <Link key={u.id} className="li" to={`/admin/users/${u.id}`}><Avatar name={u.name} email={u.email} />
          <div className="grow"><b>{u.name || u.email}</b><span>{cap(u.plan)} plan</span></div>
          <div style={{ width: 170 }}><Meter value={Number(u.micro)} max={u.budget} label={`${rupees(toInr(u.micro))} of ${rupees(toInr(u.budget))}`} /></div></Link>)
          : <Empty title="No AI usage this month" />}</div>
      </Card>
      <Card title="Models" sub="This month" flush>
        <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Model</th><th className="n">Requests</th><th className="n">Tokens in</th><th className="n">Tokens out</th></tr></thead><tbody>
          {d.models.length ? d.models.map((m: any) => <tr key={m.model}><td className="mono">{m.model}</td><td className="n">{num(m.requests)}</td><td className="n">{compact(m.tokens_in)}</td><td className="n">{compact(m.tokens_out)}</td></tr>) : <tr><td colSpan={4}><Empty title="No requests this month" /></td></tr>}
        </tbody></table></div>
        <div className="dim" style={{ fontSize: 12.5, padding: '10px 16px 12px' }}>Monthly budgets: {Object.entries(d.budgets).map(([k, v]: any) => `${cap(k)} ${rupees(toInr(v))}`).join(' · ')}. Users are paused for the month when they reach it.</div>
      </Card>
    </div>
  </>;
}
