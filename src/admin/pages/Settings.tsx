import { useEffect, useState } from 'react';
import api from '../../hooks/useApi';
import { Card, ErrorBox, Loading, PageHead, Seg, Switch, cap, errMsg, inr, num, rupees, useData, useToast } from '../ui';

export default function SettingsPage() {
  const toast = useToast();
  const { data: d, error, loading, reload } = useData<any>('/admin/settings');
  const [ann, setAnn] = useState(''); const [lvl, setLvl] = useState('info'); const [busy, setBusy] = useState(false);
  useEffect(() => { if (d) { setAnn(d.settings.announcement); setLvl(d.settings.announcement_level); } }, [d]);
  if (loading && !d) return <Loading rows={2} />;
  if (error && !d) return <ErrorBox text={error} retry={reload} />;
  const save = async (changes: any, ok: string) => {
    setBusy(true);
    try { await api.put('/admin/settings', changes); toast(ok); reload(); } catch (e) { toast(errMsg(e), true); } finally { setBusy(false); }
  };
  const open = d.settings.signups_open !== 'false';

  return <>
    <PageHead title="Settings" sub="Changes apply within 30 seconds for everyone." />
    <div className="g g2">
      <Card title="Announcement" sub="Shown at the top of every user's dashboard">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field"><label htmlFor="an">Message</label><textarea id="an" className="ta" rows={3} maxLength={300} value={ann} onChange={(e) => setAnn(e.target.value)} placeholder="DevMind 1.5 is out: browser testing, MCP tools and Deep mode." /><span className="dim" style={{ fontSize: 12 }}>{ann.length}/300. Leave empty to hide it.</span></div>
          <div className="field"><label>Style</label><Seg value={lvl} onChange={setLvl} options={[['info', 'News'], ['success', 'Good news'], ['warning', 'Warning']]} /></div>
          {ann.trim() && <div className={`banner ${lvl}`}>{ann}</div>}
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn pri" disabled={busy || (ann === d.settings.announcement && lvl === d.settings.announcement_level)} onClick={() => save({ announcement: ann.trim(), announcement_level: lvl }, ann.trim() ? 'Announcement published' : 'Announcement removed')}>{ann.trim() ? 'Publish' : 'Remove'}</button>
            {d.settings.announcement && <button className="btn" disabled={busy} onClick={() => save({ announcement: '' }, 'Announcement removed')}>Remove</button>}
          </div>
        </div>
      </Card>
      <Card title="Sign-ups">
        <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
          <Switch on={open} label="Allow new sign-ups" onChange={(v) => save({ signups_open: String(v) }, v ? 'New sign-ups are open' : 'New sign-ups are paused')} />
          <div><b style={{ fontWeight: 500 }}>Allow new sign-ups</b><p className="mut" style={{ margin: '4px 0 0' }}>{open ? 'Anyone with a Gmail address can create an account.' : "Paused. Existing users can still sign in; new people see a message to try later."}</p></div>
        </div>
      </Card>
    </div>
    <Card title="Plans" sub="Set in the server code. Ask Claude to change them." flush>
      <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Plan</th><th className="n">Price a month</th><th className="n">Requests a day</th><th className="n">AI budget a month</th></tr></thead><tbody>
        {Object.keys(d.limits).map((p) => <tr key={p}><td>{cap(p)}</td><td className="n">{d.prices[p] ? inr(d.prices[p].inr) + (p === 'team' ? ' a seat' : '') : 'Free'}</td><td className="n">{num(d.limits[p])}</td><td className="n">{rupees(Number(d.budgets[p] || 0) / 1e6 * 88)}</td></tr>)}
      </tbody></table></div>
    </Card>
  </>;
}
