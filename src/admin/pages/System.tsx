import { CheckCircle2, XCircle } from 'lucide-react';
import { Badge, Card, Empty, ErrorBox, Kpi, LivePill, Loading, Meter, PageHead, ago, bytes, cap, duration, num, rupees, useData } from '../ui';

export default function System() {
  const { data: d, error, loading, reload, at } = useData<any>('/admin/system', 15000);
  if (loading && !d) return <Loading />;
  if (error && !d) return <><div className="banner warning">The API didn't answer: {error}</div><ErrorBox text="Check the server on AWS." retry={reload} /></>;
  const s = d.server; const memUsed = s.memTotal - s.memFree;
  const allOk = d.integrations.every((i: any) => i.ok);
  return <>
    <PageHead title="System health" sub="The API server, database and the services DevMind depends on. Updates every 15 seconds."><LivePill at={at} /></PageHead>
    <div className={`banner ${allOk ? 'success' : 'warning'}`}>{allOk ? <CheckCircle2 size={16} /> : <XCircle size={16} />}{allOk ? 'Everything is running.' : 'Some services are not set up. See the list below.'}</div>
    <div className="kpis">
      <Kpi label="API server" value={<span style={{ color: 'var(--a-ok)' }}>Online</span>} sub={`Up ${duration(s.uptimeSec)} · since ${ago(s.startedAt)}`} />
      <Kpi label="Database response" value={`${d.database.pingMs} ms`} sub={`${bytes(d.database.bytes)} stored`} />
      <Kpi label="Server load" value={s.load[0].toFixed(2)} sub={`${s.cpus} CPU${s.cpus > 1 ? 's' : ''} · 5 min avg ${s.load[1].toFixed(2)}`} />
      <Kpi label="Running version" value={<span className="mono" style={{ fontSize: 20 }}>{s.commit || 'unknown'}</span>} sub={`Node ${s.node}`} />
    </div>
    <div className="g g3">
      <Card title="Resources">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div><div className="mut" style={{ fontSize: 12.5, marginBottom: 4 }}>Memory</div><Meter value={memUsed} max={s.memTotal} label={`${bytes(memUsed)} of ${bytes(s.memTotal)}`} /></div>
          {s.disk && <div><div className="mut" style={{ fontSize: 12.5, marginBottom: 4 }}>Disk</div><Meter value={s.disk.total - s.disk.free} max={s.disk.total} label={`${bytes(s.disk.total - s.disk.free)} of ${bytes(s.disk.total)}`} /></div>}
          <div><div className="mut" style={{ fontSize: 12.5, marginBottom: 4 }}>CPU load</div><Meter value={s.load[0]} max={s.cpus} label={`${Math.round((s.load[0] / s.cpus) * 100)}% of ${s.cpus} CPU${s.cpus > 1 ? 's' : ''}`} /></div>
          <div className="kv"><span>API process</span><b>{bytes(s.rss)}</b><span>Host</span><b className="mono">{s.host}</b></div>
        </div>
      </Card>
      <Card title="Services" flush>
        <div className="list">{d.integrations.map((i: any) => <div className="li" key={i.name}>{i.ok ? <CheckCircle2 size={17} color="#3fb950" /> : <XCircle size={17} color="#f2554b" />}<div className="grow"><b>{i.name}</b><span>{i.detail}</span></div></div>)}
          <div className="li"><CheckCircle2 size={17} color={d.email7d.failed ? '#d9a23a' : '#3fb950'} /><div className="grow"><b>Emails, last 7 days</b><span>{num(d.email7d.sent)} sent · {num(d.email7d.failed)} failed</span></div></div></div>
      </Card>
      <Card title="Plan limits">
        <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Plan</th><th className="n">Requests a day</th><th className="n">AI budget a month</th></tr></thead><tbody>
          {Object.keys(d.limits).map((p) => <tr key={p}><td>{cap(p)}</td><td className="n">{num(d.limits[p])}</td><td className="n">{rupees(Number(d.budgets[p] || 0) / 1e6 * 88)}</td></tr>)}
        </tbody></table></div>
      </Card>
    </div>
    <div className="g g2">
      <Card title="Recent errors" flush>
        <div className="tbl-wrap" style={{ maxHeight: 380 }}><table className="tbl"><thead><tr><th>When</th><th>Feature</th><th>Error</th></tr></thead><tbody>
          {d.recentErrors.length ? d.recentErrors.map((e: any, i: number) => <tr key={i}><td className="mut" style={{ whiteSpace: 'nowrap' }}>{ago(e.created_at)}</td><td>{cap(String(e.action).split(':')[0])}</td><td className="mono" style={{ color: '#ffb4ae' }}>{e.error_message || 'No message'}</td></tr>)
            : <tr><td colSpan={3}><Empty title="No errors recorded" /></td></tr>}
        </tbody></table></div>
      </Card>
      <Card title="Database tables" flush>
        <div className="tbl-wrap" style={{ maxHeight: 380 }}><table className="tbl"><thead><tr><th>Table</th><th className="n">Rows</th></tr></thead><tbody>
          {d.database.tables.map((t: any) => <tr key={t.name}><td className="mono">{t.name}</td><td className="n">{num(t.rows)}</td></tr>)}
        </tbody></table></div>
      </Card>
    </div>
    <div className="dim" style={{ fontSize: 12.5 }}>Checked {ago(d.ts)}. <Badge>{s.host}</Badge></div>
  </>;
}
