import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../hooks/useApi';
import '../panel.css';

// Opened by the extension's "Sign in". Hands the account key back to the editor through
// its URI handler (vscode://, cursor://, windsurf://…), so nobody copies keys by hand.
const SCHEME_OK = /^[a-z][a-z0-9+.-]{1,30}$/;
const EXT_OK = /^[A-Za-z0-9-]+\.[A-Za-z0-9-]+$/;
const EDITOR_NAMES: Record<string, string> = { vscode: 'VS Code', 'vscode-insiders': 'VS Code Insiders', cursor: 'Cursor', windsurf: 'Windsurf', vscodium: 'VSCodium' };

export default function Connect() {
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const scheme = (params.get('scheme') || 'vscode').toLowerCase();
  const ext = params.get('ext') || 'singhji-tech.devmind-agent';
  const state = params.get('state') || '';
  const valid = SCHEME_OK.test(scheme) && EXT_OK.test(ext) && /^[A-Za-z0-9_-]{8,128}$/.test(state);
  const editor = EDITOR_NAMES[scheme] || 'your editor';
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  const [name, setName] = useState('');

  useEffect(() => {
    if (!valid) { setError('This sign-in link is incomplete. Click Sign in in your editor again.'); return; }
    api.get('/auth/me').then((r) => {
      const key = r.data?.api_key;
      if (!key) throw new Error('No key');
      setName((r.data?.name || '').split(' ')[0]);
      const url = `${scheme}://${ext}/auth?key=${encodeURIComponent(key)}&state=${encodeURIComponent(state)}`;
      setLink(url);
      window.location.href = url;
    }).catch(() => setError('Could not load your account. Sign in again and retry.'));
  }, [valid, scheme, ext, state]);

  return (
    <div className="center-page">
      <div className="connect-card">
        <div className="connect-logos"><img className="lg-img" src="/logo.svg" alt="DevMind" /><div className="dots"><i /><i /><i /></div><span className="ed">⌘</span></div>
        {error ? (
          <>
            <h1>Couldn’t connect</h1>
            <p>{error}</p>
            <Link className="pill-btn dark" to="/">Go to dashboard</Link>
          </>
        ) : (
          <>
            <h1>{link ? `Opening ${editor}…` : 'Connecting…'}</h1>
            <p>{name ? `Signed in as ${name}. ` : ''}Allow your browser to open {editor} when it asks. DevMind connects automatically.</p>
            {link && <a className="pill-btn" href={link}>Open {editor}</a>}
            <span className="au-small">Once {editor} says “Connected”, you can close this tab.</span>
          </>
        )}
      </div>
    </div>
  );
}
