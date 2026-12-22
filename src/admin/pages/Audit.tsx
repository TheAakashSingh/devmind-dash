import { Link } from 'react-router-dom';
import { Card, Empty, ErrorBox, Loading, PageHead, dateTime, useData } from '../ui';

const LABEL: Record<string, (d: any) => string> = {
  'plan.set': (d) => d?.plan === 'free' ? 'Moved to the free plan' : `Set plan to ${d?.plan} for ${d?.days} days`,
  'plan.extend': (d) => `Added ${d?.days} days to the plan`,
  'user.block': () => 'Blocked the account', 'user.unblock': () => 'Unblocked the account',
  'admin.grant': () => 'Gave admin access', 'admin.revoke': () => 'Removed admin access',
  'user.rotate_key': () => 'Created a new API key', 'user.reset_today': (d) => `Reset today's usage (${d?.rows ?? 0} requests)`,
  'user.delete': (d) => `Deleted the account ${d?.email || ''}`, 'email.user': (d) => `Emailed: "${d?.subject}"`,
  'email.broadcast': (d) => `Sent "${d?.subject}" to ${d?.recipients} people`, 'settings.update': (d) => `Changed settings: ${Object.keys(d || {}).join(', ')}`,
  'rule.create': (d) => `Added the rule "${d?.name}"`, 'rule.update': () => 'Edited an agent rule', 'rule.delete': () => 'Deleted an agent rule',
};

export default function Audit() {
  const { data: d, error, loading, reload } = useData<any>('/admin/audit', 30000);
  if (loading && !d) return <Loading rows={2} />;
  if (error && !d) return <ErrorBox text={error} retry={reload} />;
  return <>
    <PageHead title="Audit log" sub="Every change made from this console, newest first. Entries can't be edited or removed." />
    <Card flush>
      <div className="tbl-wrap"><table className="tbl cards"><thead><tr><th>When</th><th>Admin</th><th>What happened</th><th>Account</th></tr></thead><tbody>
        {d.items.length ? d.items.map((a: any) => <tr key={a.id}>
          <td data-l="When" className="mut" style={{ whiteSpace: 'nowrap' }}>{dateTime(a.created_at)}</td>
          <td data-l="Admin">{a.admin_email || '—'}</td>
          <td className="wide">{(LABEL[a.action] || (() => a.action))(a.detail)}</td>
          <td data-l="Account">{a.target_email ? <Link to={`/admin/users/${a.target}`} style={{ textDecoration: 'underline', textDecorationColor: '#3a3a42' }}>{a.target_email}</Link> : a.action.startsWith('email.broadcast') ? a.target : <span className="dim">—</span>}</td>
        </tr>) : <tr><td colSpan={4}><Empty title="No changes yet">Plan changes, blocks, emails and settings show up here.</Empty></td></tr>}
      </tbody></table></div>
    </Card>
  </>;
}
