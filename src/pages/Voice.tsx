import { useEffect, useRef, useState } from 'react';
import { Mic, Square, Copy, Send } from 'lucide-react';
import api from '../hooks/useApi';

type State = 'idle' | 'recording' | 'working';

const toBase64 = (blob: Blob) => new Promise<string>((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(String(r.result).split(',')[1] || '');
  r.onerror = () => reject(r.error);
  r.readAsDataURL(blob);
});

export default function Voice() {
  const [state, setState] = useState<State>('idle');
  const [text, setText] = useState('');
  const [lang, setLang] = useState<'auto' | 'en' | 'hi'>('auto');
  const [error, setError] = useState('');
  const [secs, setSecs] = useState(0);
  const rec = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const timer = useRef<number | null>(null);

  useEffect(() => () => { if (timer.current) window.clearInterval(timer.current); rec.current?.stream.getTracks().forEach((t) => t.stop()); }, []);

  const start = async () => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      const r = new MediaRecorder(stream, { mimeType: type });
      chunks.current = [];
      r.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      r.onstop = () => { stream.getTracks().forEach((t) => t.stop()); void send(new Blob(chunks.current, { type })); };
      r.start();
      rec.current = r;
      setSecs(0);
      timer.current = window.setInterval(() => setSecs((s) => { if (s >= 299) stop(); return s + 1; }), 1000);
      setState('recording');
    } catch {
      setError('Allow microphone access in your browser to use voice input.');
    }
  };

  const stop = () => {
    if (timer.current) { window.clearInterval(timer.current); timer.current = null; }
    if (rec.current?.state === 'recording') { setState('working'); rec.current.stop(); }
  };

  const send = async (blob: Blob) => {
    try {
      const audio = await toBase64(blob);
      const r = await api.post('/voice/transcribe', { audio, mimeType: blob.type, language: lang === 'auto' ? undefined : lang });
      const t = String(r.data?.text || '');
      setText((prev) => (prev ? prev.trimEnd() + ' ' : '') + t);
      if (!t) setError('No speech was heard. Try again a little closer to the mic.');
    } catch (e: any) {
      setError(e?.response?.data?.error || 'Could not transcribe. Try again.');
    } finally {
      setState('idle');
    }
  };

  const toEditor = () => {
    window.location.href = `vscode://singhji-tech.devmind-agent/prompt?text=${encodeURIComponent(text.slice(0, 6000))}`;
  };

  const mm = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;

  return (
    <>
      <div className="ws-title-row">
        <h1 className="ws-title">Voice input</h1>
        <div className="seg" role="group" aria-label="Spoken language">
          <button className={lang === 'auto' ? 'on' : ''} onClick={() => setLang('auto')}>Detect</button>
          <button className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>English</button>
          <button className={lang === 'hi' ? 'on' : ''} onClick={() => setLang('hi')}>Hindi</button>
        </div>
      </div>
      <p className="ws-lead">Speak your task in English, Hindi or Hinglish. Check the text, then send it to the DevMind chat in your editor. Nothing runs until you press send there.</p>

      {error && <div className="note err">{error}</div>}

      <div className="card" style={{ display: 'grid', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          {state === 'recording'
            ? <button className="pill-btn" onClick={stop}><Square size={16} /> Stop · {mm}</button>
            : <button className="pill-btn" onClick={start} disabled={state === 'working'}><Mic size={16} /> {state === 'working' ? 'Writing it down…' : text ? 'Record more' : 'Start recording'}</button>}
          <span className="meta">Up to 5 minutes a recording.</span>
        </div>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={8}
          placeholder="Your words appear here. You can edit them before sending."
          style={{ width: '100%', resize: 'vertical', font: 'inherit', padding: 12, borderRadius: 10, border: '1px solid var(--line, #2a2a2a)', background: 'transparent', color: 'inherit' }}
        />
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="pill-btn" disabled={!text.trim()} onClick={toEditor}><Send size={16} /> Send to VS Code</button>
          <button className="pill-btn dark" disabled={!text.trim()} onClick={() => navigator.clipboard.writeText(text)}><Copy size={16} /> Copy</button>
          <button className="pill-btn dark" disabled={!text} onClick={() => setText('')}>Clear</button>
        </div>
      </div>
    </>
  );
}
