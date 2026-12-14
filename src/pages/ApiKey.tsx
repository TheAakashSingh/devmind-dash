import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Eye, EyeOff } from 'lucide-react';
import api from '../hooks/useApi';

const OPEN_VSX = 'https://open-vsx.org/extension/DevmindAi/devmind-ai';
const VS_MARKETPLACE = 'https://marketplace.visualstudio.com/items?itemName=DevmindAi.devmind-ai';

export default function ApiKey() {
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState(false);
  const [apiKey, setApiKey] = useState(localStorage.getItem('devmind_apikey') || '');

  useEffect(() => {
    api.get('/auth/me').then((res) => {
      if (res.data?.api_key) {
        localStorage.setItem('devmind_apikey', res.data.api_key);
        setApiKey(res.data.api_key);
      }
    });
  }, []);

  const shown = useMemo(() => (!apiKey ? 'Loading…' : visible ? apiKey : `${apiKey.slice(0, 6)}${'•'.repeat(22)}${apiKey.slice(-4)}`), [apiKey, visible]);

  const copy = async () => {
    if (!apiKey) return;
    await navigator.clipboard.writeText(apiKey);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <>
      <div className="up-head">
        <div>
          <h1>Extension setup</h1>
          <p>Connect DevMind in your editor. It takes about a minute.</p>
        </div>
      </div>

      <div className="up-card">
        <div className="up-card-h"><div><h2>Your API key</h2><div className="sub">Paste it into the extension. Keep it private, like a password.</div></div></div>
        <div className="up-key">
          <code>{shown}</code>
          <button className="ghost-button" onClick={() => setVisible((v) => !v)} aria-label={visible ? 'Hide key' : 'Show key'}>{visible ? <EyeOff size={15} /> : <Eye size={15} />}</button>
          <button className="primary-button" onClick={copy} disabled={!apiKey}>{copied ? <><Check size={15} /> Copied</> : <><Copy size={15} /> Copy key</>}</button>
        </div>
      </div>

      <div className="up-grid main" style={{ marginTop: 14 }}>
        <div className="up-card">
          <div className="up-card-h"><h2>Connect in four steps</h2></div>
          <ol className="up-steps">
            <li><div><b>Install DevMind</b><p>VS Code: <a className="up-link-inline" href={VS_MARKETPLACE} target="_blank" rel="noreferrer">VS Code Marketplace</a>. Cursor, Windsurf or VSCodium: <a className="up-link-inline" href={OPEN_VSX} target="_blank" rel="noreferrer">Open VSX</a>.</p></div></li>
            <li><div><b>Open the command palette</b><p>Press <span className="up-kbd">Ctrl</span> <span className="up-kbd">Shift</span> <span className="up-kbd">P</span> (<span className="up-kbd">⌘</span> <span className="up-kbd">Shift</span> <span className="up-kbd">P</span> on Mac).</p></div></li>
            <li><div><b>Run “DevMind: Set API Key”</b><p>Paste the key above. It’s stored in your editor’s secure storage, not in settings.json.</p></div></li>
            <li><div><b>Ask the agent</b><p>Open the DevMind sidebar, keep the mode on Agent, and describe what to build or fix.</p></div></li>
          </ol>
        </div>

        <div className="up-grid" style={{ alignContent: 'start' }}>
          <div className="up-card">
            <div className="up-card-h"><h2>Teach it your project</h2></div>
            <p className="sub" style={{ marginTop: 0 }}>Add a <code>.devmind/rules.md</code> file to your repo with your conventions. DevMind also reads <code>AGENTS.md</code> and <code>.cursorrules</code>. Run <b>DevMind: Edit Project Rules</b> to create one.</p>
          </div>
          <div className="up-card">
            <div className="up-card-h"><h2>Useful commands</h2></div>
            <div className="up-list">
              {[
                ['DevMind: Keep All Agent Changes', 'Accept every pending edit'],
                ['DevMind: Undo All Agent Changes', 'Restore every edited file'],
                ['DevMind: Manage Memories', 'See or delete what it remembers'],
                ['DevMind: Set API Key', 'Connect or switch accounts'],
              ].map(([c, d]) => (
                <div className="up-row" key={c} style={{ gridTemplateColumns: 'minmax(0,1fr)' }}>
                  <div><div className="t">{c}</div><div className="m">{d}</div></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
