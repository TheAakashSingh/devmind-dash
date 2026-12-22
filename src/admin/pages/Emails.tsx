import { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import api from '../../hooks/useApi';
import { Badge, Card, Empty, ErrorBox, Loading, Meter, Modal, PageHead, ago, cap, errMsg, num, useData, useToast } from '../ui';

const SEGMENTS: Array<[string, string, string]> = [
  ['all', 'Everyone', 'All accounts that are not blocked'],
  ['paid', 'Paying customers', 'Solo, Pro and Team with an active plan'],
  ['free', 'Free users', 'Everyone on the free plan'],
  ['expired', 'Expired plans', 'Paid before, plan has ended'],
  ['inactive', 'Inactive for 14 days', 'Signed up but no requests in two weeks'],
];
const KIND: Record<string, string> = { otp: 'Sign-in code', welcome: 'Welcome', receipt: 'Receipt', admin: 'To one user', broadcast: 'Announcement', test: 'Test', system: 'System' };

export default function Emails() {
  const toast = useToast();
  const { data: d, error, loading, reload } = useData<any>('/admin/emails', 5000);
  const [segment, setSegment] = useState('all');
  const [subject, setSubject] = useState(''); const [body, setBody] = useState('');
  const [bl, setBl] = useState(''); const [bu, setBu] = useState('https://devmind.singhjitech.com');
  const [html, setHtml] = useState(''); const [busy, setBusy] = useState(false); const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => api.post('/admin/emails/preview', { subject: subject || 'Your subject', body: body || 'Your message shows here.', buttonLabel: bl, buttonUrl: bu }).then((r) => setHtml(r.data.html)).catch(() => {}), 350);
    return () => clearTimeout(t);
  }, [subject, body, bl, bu]);

  if (loading && !d) return <Loading />;
  if (error && !d) return <ErrorBox text={error} retry={reload} />;
  const count = d.counts[segment] || 0;
  const payload = { segment, subject, body, buttonLabel: bl, buttonUrl: bu };
  const ready = subject.trim() && body.trim();
  const send = async (test: boolean) => {
    setBusy(true);
    try { const r = await api.post('/admin/emails/send', { ...payload, test }); toast(test ? `Test sent to ${r.data.to}` : `Sending to ${num(r.data.total)} people`); setConfirm(false); reload(); }
    catch (e) { toast(errMsg(e), true); } finally { setBusy(false); }
  };

  return <>
    <PageHead title="Emails" sub={<>Send an update to a group of users. Every email goes out as <b style={{ color: 'var(--a-text)' }}>{d.from}</b> with the same clean template.</>} />
    {!d.configured && <div className="banner warning">Email isn't set up on the server, so nothing can be sent yet.</div>}
    {d.sending && <Card title="Sending now" sub={d.sending.subject}><Meter value={d.sending.sent + d.sending.failed} max={d.sending.total} label={`${num(d.sending.sent)} sent${d.sending.failed ? `, ${num(d.sending.failed)} failed` : ''} of ${num(d.sending.total)}`} /></Card>}
    <div className="g g2">
      <Card title="Write">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field"><label htmlFor="seg">Send to</label>
            <select id="seg" className="sel" value={segment} onChange={(e) => setSegment(e.target.value)}>{SEGMENTS.map(([k, l]) => <option key={k} value={k}>{l} ({num(d.counts[k])})</option>)}</select>
            <span className="dim" style={{ fontSize: 12.5 }}>{SEGMENTS.find((s) => s[0] === segment)?.[2]}</span></div>
          <div className="field"><label htmlFor="sub">Subject</label><input id="sub" className="inp" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={150} placeholder="DevMind 1.5 is here" /></div>
          <div className="field"><label htmlFor="msg">Message</label><textarea id="msg" className="ta" rows={9} value={body} onChange={(e) => setBody(e.target.value)} placeholder={'Hi,\n\nLeave a blank line between paragraphs.'} /></div>
          <div className="g g2" style={{ gap: 10 }}>
            <div className="field"><label htmlFor="bl">Button text (optional)</label><input id="bl" className="inp" value={bl} onChange={(e) => setBl(e.target.value)} placeholder="Update DevMind" /></div>
            <div className="field"><label htmlFor="bu">Button link</label><input id="bu" className="inp" value={bu} onChange={(e) => setBu(e.target.value)} placeholder="https://…" /></div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn" disabled={busy || !ready || !d.configured} onClick={() => send(true)}>Send a test to me</button>
            <button className="btn pri" disabled={busy || !ready || !count || !!d.sending || !d.configured} onClick={() => setConfirm(true)}><Send />Send to {num(count)} {count === 1 ? 'person' : 'people'}</button>
          </div>
        </div>
      </Card>
      <Card title="Preview" sub="As it looks in Gmail"><iframe className="preview-frame" title="Email preview" srcDoc={html} sandbox="" /></Card>
    </div>
    <Card title="Recently sent" sub="Last 60 emails" flush>
      <div className="tbl-wrap"><table className="tbl cards"><thead><tr><th>When</th><th>To</th><th>Subject</th><th>Type</th><th>Result</th></tr></thead><tbody>
        {d.log.length ? d.log.map((m: any) => <tr key={m.id}><td data-l="When" className="mut">{ago(m.created_at)}</td><td className="wide">{m.to_email}</td><td data-l="Subject">{m.subject}</td><td data-l="Type">{KIND[m.kind] || cap(m.kind)}</td>
          <td data-l="Result">{m.status === 'sent' ? <Badge tone="ok">Sent</Badge> : <Badge tone="bad">{(m.error || 'Failed').slice(0, 40)}</Badge>}</td></tr>)
          : <tr><td colSpan={5}><Empty title="No emails yet">Sign-in codes, receipts and announcements show up here.</Empty></td></tr>}
      </tbody></table></div>
    </Card>
    <Modal open={confirm} title={`Send to ${num(count)} ${count === 1 ? 'person' : 'people'}?`} sub={`"${subject}" goes to ${SEGMENTS.find((s) => s[0] === segment)?.[1].toLowerCase()}. You can't unsend it.`} onClose={() => setConfirm(false)}
      footer={<><button className="btn" onClick={() => setConfirm(false)}>Cancel</button><button className="btn pri" disabled={busy} onClick={() => send(false)}>Send now</button></>} />
  </>;
}
