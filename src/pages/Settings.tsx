import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../hooks/useApi';
import { useAuth } from '../hooks/useAuth';

export default function Settings() {
  const [me, setMe] = useState<any>(null);
  const [show, setShow] = useState(false);
  const [copied, setCopied] = useState(false);
  const { logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => { api.get('/auth/me').then((r) => setMe(r.data)).catch(() => undefined); }, []);

  const key: string = me?.api_key || '';
  const copy = async () => { if (!key) return; await navigator.clipboard.writeText(key); setCopied(true); setTimeout(() => setCopied(false), 1600); };

  return (
    <>
      <h1 className="ws-title">My settings</h1>
      <div className="card">
        <div className="card-h"><div className="t"><b>Account</b></div><button className="pill-btn dark" onClick={() => { logout(); navigate('/login'); }}>Sign out</button></div>
        <dl className="kv">
          <dt>Name</dt><dd>{me?.name || '—'}</dd>
          <dt>Email</dt><dd>{me?.email || '—'}</dd>
          <dt>Plan</dt><dd>{(me?.plan || 'free').toUpperCase()}</dd>
          <dt>Member since</dt><dd>{me?.created_at ? new Date(me.created_at).toLocaleDateString() : '—'}</dd>
        </dl>
      </div>

      <div className="card">
        <div className="card-h"><div className="t"><b>Editor sign-in</b></div></div>
        <p className="meta" style={{ marginTop: 8 }}>Click <b>Sign in</b> in the DevMind sidebar of your editor. It connects automatically through this site, so there’s nothing to copy.</p>
        <details className="adv" style={{ marginTop: 14 }}>
          <summary>Editor can’t open links? Connect manually</summary>
          <p className="meta" style={{ marginTop: 8 }}>Run “DevMind: Set API Key” in your editor and paste this key. Treat it like a password.</p>
          <div className="keybox">
            <code>{!key ? 'Loading…' : show ? key : `${key.slice(0, 6)}${'•'.repeat(20)}${key.slice(-4)}`}</code>
            <button className="pill-btn dark" onClick={() => setShow((s) => !s)}>{show ? 'Hide' : 'Show'}</button>
            <button className="pill-btn" onClick={copy} disabled={!key}>{copied ? 'Copied' : 'Copy'}</button>
          </div>
        </details>
      </div>
    </>
  );
}
