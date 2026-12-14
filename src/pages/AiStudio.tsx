import { useEffect, useState } from 'react';
import api from '../hooks/useApi';

type Intent = 'build' | 'debug' | 'refactor' | 'optimize' | 'secure';

const INTENTS: Array<{ id: Intent; d: string }> = [
  { id: 'build', d: 'Implement features fully' },
  { id: 'debug', d: 'Root cause, then minimal fix' },
  { id: 'refactor', d: 'Same behavior, cleaner code' },
  { id: 'optimize', d: 'Measurable speed-ups' },
  { id: 'secure', d: 'Hardening and safe defaults' },
];

export default function AiStudio() {
  const [intent, setIntent] = useState<Intent>('build');
  const [autoVerify, setAutoVerify] = useState(false);
  const [projectMemory, setProjectMemory] = useState('');
  const [temperature, setTemperature] = useState(0.15);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    api.get('/preferences')
      .then((res) => {
        setIntent(res.data?.defaultIntent || 'build');
        setAutoVerify(Boolean(res.data?.autoVerify));
        setProjectMemory(String(res.data?.projectMemory || ''));
        setTemperature(Number(res.data?.preferredTemperature ?? 0.15));
      })
      .finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setSaving(true);
    setMsg(null);
    try {
      await api.patch('/preferences', { defaultIntent: intent, autoVerify, projectMemory, preferredTemperature: temperature });
      setMsg({ ok: true, text: 'Settings saved. They apply to your next request.' });
    } catch (e: any) {
      setMsg({ ok: false, text: e?.response?.data?.error || 'Could not save. Check your connection and try again.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="empty">Loading settings…</div>;

  return (
    <>
      <div className="ws-title-row">
        <h1 className="ws-title">Agent, rules & memory</h1>
        <button className="pill-btn" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
      </div>
      <p className="ws-lead">Defaults for every editor you sign in from.</p>

      {msg && <div className={`note ${msg.ok ? 'ok' : 'err'}`}>{msg.text}</div>}

      <div className="ws-grid">
        <div className="card field">
          <label>Default focus</label>
          <span className="hint">How the agent approaches a request unless you pick another focus in the chat.</span>
          <div className="chips">
            {INTENTS.map((i) => (
              <button key={i.id} className={intent === i.id ? 'on' : ''} onClick={() => setIntent(i.id)}><b>{i.id}</b><span>{i.d}</span></button>
            ))}
          </div>
        </div>

        <div className="card field">
          <label>Project rules and local memory</label>
          <span className="hint">In your repo, put conventions in <code>.devmind/rules.md</code> (also reads <code>AGENTS.md</code> and <code>.cursorrules</code>). Preferences you tell the agent are saved locally in your editor; open them with the <b>Memory</b> button in the chat.</span>
        </div>

        <div className="card field">
          <label htmlFor="pm">Account memory</label>
          <span className="hint">Notes the agent reads on every request from any project, such as your stack, style or team conventions. For one repo, use <code>.devmind/rules.md</code> instead.</span>
          <textarea id="pm" value={projectMemory} onChange={(e) => setProjectMemory(e.target.value)} placeholder={'- We use pnpm and TypeScript strict mode\n- API errors return { code, message }\n- Write tests with Vitest'} />
        </div>

        <div className="ws-grid g2">
          <div className="card row-sb" style={{ marginTop: 0 }}>
            <div className="field"><label>Verify after edits</label><span className="hint">Run your lint, test and build scripts after code actions.</span></div>
            <button className={`switch${autoVerify ? ' on' : ''}`} role="switch" aria-checked={autoVerify} aria-label="Verify after edits" onClick={() => setAutoVerify((v) => !v)} />
          </div>
          <div className="card field">
            <label htmlFor="temp">Creativity: {temperature.toFixed(2)}</label>
            <input id="temp" className="up-range" style={{ accentColor: '#3b82f6' }} type="range" min={0} max={1} step={0.05} value={temperature} onChange={(e) => setTemperature(Number(e.target.value))} />
            <span className="hint">Lower is more precise and repeatable. Most coding work is best between 0.1 and 0.3.</span>
          </div>
        </div>
      </div>
    </>
  );
}
