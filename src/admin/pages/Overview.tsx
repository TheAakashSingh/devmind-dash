import { Link } from 'react-router-dom';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AX, Avatar, Card, ChartTip, Delta, Empty, ErrorBox, Kpi, LivePill, Loading, PageHead, PlanBadge, Spark, ago, cap, compact, dayLabel, inr, money, num, pct, rupees, useData } from '../ui';

const PLAN_COLOR: Record<string, string> = { free: '#686871', solo: '#4b8cf7', pro: '#9b82ff', team: '#3fb9a5', expired: '#d9a23a' };

export default function Overview() {
  const { data: d, error, loading, reload, at } = useData<any>('/admin/overview', 30000);
  if (loading && !d) return <Loading />;
  if (error && !d) return <ErrorBox text={error} retry={reload} />;
  const k = d.kpis;
  const mrr = Number(k.mrr_paise) / 100;
  const margin = mrr > 0 ? Math.round(((mrr - k.spend_month_inr) / mrr) * 100) : null;
  const errRate = k.req_1d ? (k.err_1d / k.req_1d) * 100 : 0;
  const reqs = d.requests.map((r: any) => ({ ...r, label: dayLabel(r.day) }));
  const signups = d.signups.map((r: any) => ({ ...r, label: dayLabel(r.day) }));
  const revenue = d.revenue.map((r: any) => ({ day: r.day, label: dayLabel(r.day), rupees: Number(r.paise) / 100 }));
  const planTotal = d.plans.reduce((s: number, p: any) => s + p.count, 0);
  const featTotal = d.features.reduce((s: number, p: any) => s + p.count, 0);

  return <>
    <PageHead title="Overview" sub="How DevMind is doing right now. Numbers refresh every 30 seconds."><LivePill at={at} /></PageHead>

    <div className="kpis">
      <Kpi label="Total users" value={num(k.users)} sub={<><Delta now={k.new_30d} prev={k.new_prev_30d} />{num(k.new_30d)} joined in 30 days</>} spark={<Spark data={signups} k="count" />} />
      <Kpi label="Using DevMind now" value={num(k.active_now)} sub={<>{num(k.active_1h)} in the last hour</>} spark={<Spark data={reqs} k="users" color="#3fb950" />} />
      <Kpi label="Active users" value={<>{num(k.dau)}<span className="dim" style={{ fontSize: 15, fontWeight: 500 }}> today</span></>} sub={<>{num(k.wau)} this week · {num(k.mau)} this month</>} />
      <Kpi label="Requests today" value={num(k.req_1d)} sub={<><Delta now={k.req_1d} prev={k.req_prev_1d} />vs yesterday</>} spark={<Spark data={reqs} k="requests" />} />
      <Kpi label="Paying customers" value={num(k.paid)} sub={<>{pct(k.paid, k.users)}% of users</>} />
      <Kpi label="Monthly recurring revenue" value={rupees(mrr)} sub={<>From active paid plans</>} />
      <Kpi label="Revenue, last 30 days" value={inr(k.rev_30d_paise)} sub={<><Delta now={Number(k.rev_30d_paise)} prev={Number(k.rev_prev_30d_paise)} />{inr(k.rev_all_paise)} all time</>} spark={<Spark data={revenue} k="rupees" color="#9b82ff" />} />
      <Kpi label="AI cost this month" value={rupees(k.spend_month_inr)} sub={margin !== null ? <><span className={`delta ${margin >= 40 ? 'up' : margin >= 0 ? 'flat' : 'down'}`}>{margin}% margin</span>on MRR</> : 'No paid plans yet'} />
    </div>

    <div className="g g-main">
      <Card title="Requests and active users" sub="Last 30 days" actions={<div className="legend"><span><i style={{ background: '#4b8cf7' }} />Requests</span><span><i style={{ background: '#3fb950' }} />Active users</span></div>}>
        <div style={{ height: 260 }}><ResponsiveContainer><AreaChart data={reqs} margin={{ left: -18, right: 6, top: 8 }}>
          <defs><linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4b8cf7" stopOpacity={.3} /><stop offset="1" stopColor="#4b8cf7" stopOpacity={0} /></linearGradient></defs>
          <CartesianGrid stroke="#232329" vertical={false} /><XAxis dataKey="label" {...AX} interval={4} /><YAxis {...AX} tickFormatter={compact} />
          <Tooltip content={<ChartTip />} cursor={{ stroke: '#2e2e35' }} />
          <Area type="monotone" dataKey="requests" name="Requests" stroke="#4b8cf7" strokeWidth={2} fill="url(#gr)" />
          <Area type="monotone" dataKey="users" name="Active users" stroke="#3fb950" strokeWidth={2} fill="transparent" />
        </AreaChart></ResponsiveContainer></div>
      </Card>
      <Card title="Plans" sub={`${num(planTotal)} users`}>
        {d.plans.map((p: any) => <div className="hbar" key={p.plan}><span>{cap(p.plan)}</span><div className="bar"><i style={{ width: `${Math.max(2, pct(p.count, planTotal))}%`, background: PLAN_COLOR[p.plan] || '#686871' }} /></div><span className="v">{num(p.count)}</span></div>)}
        <div style={{ borderTop: '1px solid var(--a-line)', margin: '12px 0 10px' }} />
        <div className="mut" style={{ fontSize: 12.5, marginBottom: 4 }}>Features used, last 7 days</div>
        {d.features.length ? d.features.map((f: any) => <div className="hbar" key={f.action}><span>{cap(f.action)}</span><div className="bar"><i style={{ width: `${Math.max(2, pct(f.count, featTotal))}%` }} /></div><span className="v">{compact(f.count)}</span></div>) : <Empty title="No usage yet" />}
      </Card>
    </div>

    <div className="g g2">
      <Card title="New sign-ups" sub="Last 30 days">
        <div style={{ height: 200 }}><ResponsiveContainer><BarChart data={signups} margin={{ left: -24, right: 6, top: 8 }}>
          <CartesianGrid stroke="#232329" vertical={false} /><XAxis dataKey="label" {...AX} interval={5} /><YAxis {...AX} allowDecimals={false} />
          <Tooltip content={<ChartTip />} cursor={{ fill: 'rgba(255,255,255,.03)' }} /><Bar dataKey="count" name="Sign-ups" fill="#4b8cf7" radius={[3, 3, 0, 0]} />
        </BarChart></ResponsiveContainer></div>
      </Card>
      <Card title="Revenue" sub="Last 30 days, INR">
        <div style={{ height: 200 }}><ResponsiveContainer><BarChart data={revenue} margin={{ left: -8, right: 6, top: 8 }}>
          <CartesianGrid stroke="#232329" vertical={false} /><XAxis dataKey="label" {...AX} interval={5} /><YAxis {...AX} tickFormatter={(v) => '₹' + compact(v)} />
          <Tooltip content={<ChartTip fmt={(v: number) => rupees(v)} />} cursor={{ fill: 'rgba(255,255,255,.03)' }} /><Bar dataKey="rupees" name="Revenue" fill="#9b82ff" radius={[3, 3, 0, 0]} />
        </BarChart></ResponsiveContainer></div>
      </Card>
    </div>

    <div className="g g3">
      <Card title="Most active this week" flush actions={<Link className="btn sm ghost" to="/admin/users?sort=requests">All users</Link>}>
        <div className="list">{d.topUsers.length ? d.topUsers.map((u: any) => <Link key={u.id} className="li" to={`/admin/users/${u.id}`}><Avatar name={u.name} email={u.email} /><div className="grow"><b>{u.name || u.email}</b><span>{u.email}</span></div><span className="num mut">{num(u.requests)}</span></Link>) : <Empty title="No activity this week" />}</div>
      </Card>
      <Card title="Newest users" flush actions={<Link className="btn sm ghost" to="/admin/users">See all</Link>}>
        <div className="list">{d.recentUsers.map((u: any) => <Link key={u.id} className="li" to={`/admin/users/${u.id}`}><Avatar name={u.name} email={u.email} /><div className="grow"><b>{u.name || u.email}</b><span>{ago(u.created_at)}</span></div><PlanBadge plan={u.plan} /></Link>)}</div>
      </Card>
      <Card title="Latest payments" flush actions={<Link className="btn sm ghost" to="/admin/payments">See all</Link>}>
        <div className="list">{d.recentPayments.length ? d.recentPayments.map((p: any) => <Link key={p.id} className="li" to={p.user_id ? `/admin/users/${p.user_id}` : '/admin/payments'}><div className="grow"><b>{p.email || 'Deleted user'}</b><span>{cap(p.plan)} · {ago(p.created_at)}</span></div><span className="num" style={{ fontWeight: 600 }}>{money(p.amount, p.currency)}</span></Link>) : <Empty title="No payments yet" />}</div>
      </Card>
    </div>
    {errRate > 2 && <div className="banner warning">{errRate.toFixed(1)}% of requests failed in the last 24 hours. <Link to="/admin/system" style={{ textDecoration: 'underline' }}>Check system health</Link></div>}
  </>;
}
