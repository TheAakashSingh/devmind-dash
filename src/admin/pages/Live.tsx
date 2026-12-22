import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AX, Avatar, Badge, Card, ChartTip, Empty, ErrorBox, Kpi, LivePill, Loading, PageHead, PlanBadge, ago, cap, num, useData } from '../ui';

const hm = (t: string) => new Date(t).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

export default function Live() {
  const [paused, setPaused] = useState(false);
  const { data: d, error, loading, reload, at } = useData<any>('/admin/live', paused ? 0 : 5000);
  if (loading && !d) return <Loading />;
  if (error && !d) return <ErrorBox text={error} retry={reload} />;
  const pm = d.perMinute.map((r: any) => ({ ...r, label: hm(r.t) }));
  const total = pm.reduce((s: number, r: any) => s + r.requests, 0);
  const errs = pm.reduce((s: number, r: any) => s + r.errors, 0);
  const last5 = pm.slice(-5).reduce((s: number, r: any) => s + r.requests, 0);
  const now5 = d.active.filter((u: any) => Date.now() - new Date(u.last_at).getTime() < 5 * 60000).length;

  return <>
    <PageHead title="Live" sub="Who is using DevMind right now. Updates every 5 seconds."><LivePill at={at} paused={paused} onToggle={() => setPaused(!paused)} /></PageHead>
    <div className="kpis">
      <Kpi label="Active in the last 5 minutes" value={num(now5)} sub={`${num(d.active.length)} in the last 15 minutes`} />
      <Kpi label="Requests, last 5 minutes" value={num(last5)} sub={`${(last5 / 5).toFixed(1)} a minute`} />
      <Kpi label="Requests, last hour" value={num(total)} />
      <Kpi label="Failed, last hour" value={num(errs)} sub={total ? `${((errs / total) * 100).toFixed(1)}% of requests` : 'No requests'} />
    </div>
    <Card title="Requests per minute" sub="Last 60 minutes">
      <div style={{ height: 220 }}><ResponsiveContainer><BarChart data={pm} margin={{ left: -24, right: 6, top: 8 }}>
        <CartesianGrid stroke="#232329" vertical={false} /><XAxis dataKey="label" {...AX} interval={9} /><YAxis {...AX} allowDecimals={false} />
        <Tooltip content={<ChartTip />} cursor={{ fill: 'rgba(255,255,255,.03)' }} />
        <Bar dataKey="requests" name="Requests" stackId="a" fill="#4b8cf7" isAnimationActive={false} />
        <Bar dataKey="errors" name="Failed" stackId="a" fill="#f2554b" radius={[3, 3, 0, 0]} isAnimationActive={false} />
      </BarChart></ResponsiveContainer></div>
    </Card>
    <div className="g g-main">
      <Card title="Latest requests" flush>
        <div className="tbl-wrap"><table className="tbl cards"><thead><tr><th>When</th><th>User</th><th>Feature</th><th>Model</th><th className="n">Time</th><th>Result</th></tr></thead><tbody>
          {d.events.length ? d.events.map((e: any) => <tr key={e.id}>
            <td data-l="When" className="mut">{ago(e.created_at)}</td>
            <td className="wide">{e.user_id ? <Link to={`/admin/users/${e.user_id}`} className="who"><Avatar name={e.name} email={e.email} /><div><b>{e.name || e.email}</b><span>{e.email}</span></div></Link> : <span className="dim">Deleted user</span>}</td>
            <td data-l="Feature">{cap(String(e.action).split(':')[0])}</td>
            <td data-l="Model" className="mono mut">{e.model || '—'}</td>
            <td data-l="Time" className="n">{e.request_ms ? (e.request_ms / 1000).toFixed(1) + 's' : '—'}</td>
            <td data-l="Result">{e.status === 'error' ? <Badge tone="bad">Failed</Badge> : <Badge tone="ok">OK</Badge>}</td>
          </tr>) : <tr><td colSpan={6}><Empty title="No requests yet" /></td></tr>}
        </tbody></table></div>
      </Card>
      <Card title="Active in the last 15 minutes" flush>
        <div className="list">{d.active.length ? d.active.map((u: any) => <Link key={u.id} className="li" to={`/admin/users/${u.id}`}>
          <Avatar name={u.name} email={u.email} /><div className="grow"><b>{u.name || u.email}</b><span>{cap(String(u.last_action).split(':')[0])} · {ago(u.last_at)}</span></div>
          <div style={{ textAlign: 'right' }}><PlanBadge plan={u.plan} /><div className="dim num" style={{ fontSize: 12 }}>{num(u.requests)} req</div></div></Link>)
          : <Empty title="Nobody right now">People show up here as soon as they use DevMind.</Empty>}</div>
      </Card>
    </div>
  </>;
}
