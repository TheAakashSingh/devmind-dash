import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import api from '../../hooks/useApi';
import { Card, Empty, ErrorBox, Loading, Modal, PageHead, Switch, ago, errMsg, useData, useToast } from '../ui';

export default function Rules() {
  const toast = useToast();
  const { data: d, error, loading, reload } = useData<any>('/admin/team-memory');
  const [edit, setEdit] = useState<any>(null); const [del, setDel] = useState<any>(null); const [busy, setBusy] = useState(false);
  if (loading && !d) return <Loading rows={2} />;
  if (error && !d) return <ErrorBox text={error} retry={reload} />;
  const act = async (fn: () => Promise<any>, ok: string) => { setBusy(true); try { await fn(); toast(ok); setEdit(null); setDel(null); reload(); } catch (e) { toast(errMsg(e), true); } finally { setBusy(false); } };
  const saveEdit = () => edit.id
    ? act(() => api.patch(`/admin/team-memory/${edit.id}`, { policyName: edit.name, policyText: edit.text, priority: Number(edit.priority) }), 'Rule saved')
    : act(() => api.post('/admin/team-memory', { policyName: edit.name, policyText: edit.text, priority: Number(edit.priority), status: 'approved' }), 'Rule added');

  return <>
    <PageHead title="Agent rules" sub="Rules DevMind follows for every user, on top of each project's own rules. Lower numbers come first.">
      <button className="btn pri" onClick={() => setEdit({ name: '', text: '', priority: 100 })}><Plus />Add rule</button>
    </PageHead>
    <Card flush>
      <div className="list">{d.items.length ? d.items.map((r: any) => <div className="li" key={r.id} style={{ alignItems: 'flex-start', padding: '14px 18px' }}>
        <Switch on={r.is_active} label={`Turn ${r.policy_name} on or off`} onChange={(v) => act(() => api.patch(`/admin/team-memory/${r.id}`, { isActive: v }), v ? 'Rule turned on' : 'Rule turned off')} />
        <div className="grow" style={{ cursor: 'pointer' }} onClick={() => setEdit({ id: r.id, name: r.policy_name, text: r.policy_text, priority: r.priority })}>
          <b>{r.policy_name} <span className="dim" style={{ fontWeight: 400, fontSize: 12.5 }}>· order {r.priority} · v{r.version} · {ago(r.updated_at)}</span></b>
          <div className="mut" style={{ fontSize: 13, whiteSpace: 'pre-wrap', marginTop: 3, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{r.policy_text}</div>
        </div>
        <button className="btn ghost sm" onClick={() => setDel(r)} aria-label={`Delete ${r.policy_name}`}><Trash2 /></button>
      </div>) : <Empty title="No rules yet">Add one, like "Explain changes in short, plain sentences".</Empty>}</div>
    </Card>
    <Modal open={!!edit} title={edit?.id ? 'Edit rule' : 'Add rule'} onClose={() => setEdit(null)}
      footer={<><button className="btn" onClick={() => setEdit(null)}>Cancel</button><button className="btn pri" disabled={busy || !edit?.name?.trim() || !edit?.text?.trim()} onClick={saveEdit}>Save rule</button></>}>
      {edit && <>
        <div className="field"><label htmlFor="rn">Name</label><input id="rn" className="inp" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} maxLength={120} /></div>
        <div className="field"><label htmlFor="rt">Rule</label><textarea id="rt" className="ta" rows={6} value={edit.text} onChange={(e) => setEdit({ ...edit, text: e.target.value })} /></div>
        <div className="field"><label htmlFor="rp">Order</label><input id="rp" className="inp" type="number" min={1} value={edit.priority} onChange={(e) => setEdit({ ...edit, priority: e.target.value })} style={{ width: 120 }} /></div>
      </>}
    </Modal>
    <Modal open={!!del} title="Delete this rule?" sub={del ? `"${del.policy_name}" stops applying right away.` : ''} onClose={() => setDel(null)}
      footer={<><button className="btn" onClick={() => setDel(null)}>Cancel</button><button className="btn bad" disabled={busy} onClick={() => act(() => api.delete(`/admin/team-memory/${del.id}`), 'Rule deleted')}>Delete rule</button></>} />
  </>;
}
