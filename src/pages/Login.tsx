import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import api from '../hooks/useApi';
import '../panel.css';

const isGmail = (e: string) => /^[^\s@]+@gmail\.com$/i.test(e.trim());

export default function Login() {
  const [mode, setMode] = useState<'signup' | 'signin'>('signin');
  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const requestOtp = async () => {
    const e = email.trim().toLowerCase();
    if (!isGmail(e)) return setError('Enter a Gmail address, like you@gmail.com.');
    if (mode === 'signup' && !name.trim()) return setError('Enter your name.');
    setLoading(true); setError('');
    try {
      await api.post('/auth/request-otp', { email: e, name: mode === 'signup' ? name.trim() : '' });
      setStep('otp');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Could not send the code. Try again in a minute.');
    } finally { setLoading(false); }
  };

  const verifyOtp = async () => {
    if (otp.trim().length !== 6) return setError('Enter the 6-digit code from your email.');
    setLoading(true); setError('');
    try {
      const res = await api.post('/auth/verify-otp', { email: email.trim().toLowerCase(), otp: otp.trim(), name: mode === 'signup' ? name.trim() : '' });
      localStorage.setItem('devmind_apikey', res.data.apiKey);
      login(res.data.token);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.error || 'That code was not accepted.');
    } finally { setLoading(false); }
  };

  return (
    <div className="au">
      <section className="au-form">
        <Link to="/" className="up-brand"><span className="lg">dm</span>DevMind</Link>
        <form className="au-box" onSubmit={(e) => { e.preventDefault(); void (step === 'email' ? requestOtp() : verifyOtp()); }}>
          {step === 'email' ? (
            <>
              <h1>{mode === 'signin' ? 'Sign in to DevMind' : 'Create your account'}</h1>
              <p>{mode === 'signin' ? 'We’ll email you a 6-digit code.' : 'Free plan included. No card needed.'}</p>
              <div className="au-tabs" role="tablist">
                <button type="button" className={mode === 'signin' ? 'on' : ''} onClick={() => { setMode('signin'); setError(''); }}>Sign in</button>
                <button type="button" className={mode === 'signup' ? 'on' : ''} onClick={() => { setMode('signup'); setError(''); }}>Create account</button>
              </div>
              {mode === 'signup' && <input type="text" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" aria-label="Your name" />}
              <input type="email" placeholder="you@gmail.com" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" aria-label="Gmail address" autoFocus />
              <button className="primary-button" type="submit" disabled={loading}>{loading ? 'Sending code…' : 'Email me a code'}</button>
            </>
          ) : (
            <>
              <h1>Check your inbox</h1>
              <p>Enter the code we sent to <b>{email.trim().toLowerCase()}</b>. It expires in 10 minutes.</p>
              <input className="au-otp" inputMode="numeric" maxLength={6} placeholder="••••••" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} autoFocus aria-label="6-digit code" />
              <button className="primary-button" type="submit" disabled={loading}>{loading ? 'Checking…' : 'Continue'}</button>
              <div className="au-small">Wrong email? <button type="button" onClick={() => { setStep('email'); setOtp(''); setError(''); }}>Go back</button> · Didn’t get it? <button type="button" onClick={() => void requestOtp()}>Send again</button></div>
            </>
          )}
          {error && <div className="up-note err">{error}</div>}
          <div className="au-small">Only Gmail addresses are supported for now.</div>
        </form>
      </section>

      <aside className="au-art" aria-hidden>
        <h2>Describe the change. Review the diff. Ship.</h2>
        <div className="au-mini">
          <div className="q">Add pagination to the orders API and update the tests</div>
          <div className="s"><i />Search "orders"<em>4 files</em></div>
          <div className="s"><i />Edit src/routes/orders.ts<em>+18 −3</em></div>
          <div className="s"><i />Edit test/orders.test.ts<em>+24</em></div>
          <div className="s"><i />Run npm test<em>exit 0</em></div>
          <div className="r"><span>2 files <b style={{ color: 'var(--add)' }}>+42</b> <b style={{ color: 'var(--del)' }}>−3</b></span><span>Keep all</span></div>
        </div>
      </aside>
    </div>
  );
}
