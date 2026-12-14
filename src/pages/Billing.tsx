import { useEffect, useState } from 'react';
import api from '../hooks/useApi';

const PLANS = [
  { id: 'solo', name: 'Solo', inr: 199, usd: 3.99, desc: 'For one developer shipping every day.', features: ['100 requests a day', 'Agent mode with checkpoints', 'Inline diffs, rules and memory', 'Email support'] },
  { id: 'pro', name: 'Pro', inr: 449, usd: 8.99, popular: true, desc: 'Heavy agent use across large codebases.', features: ['500 requests a day', 'Everything in Solo', 'Priority model routing', 'Priority support'] },
  { id: 'team', name: 'Team', inr: 349, usd: 6.99, desc: 'Shared team policies and an admin console.', features: ['2,000 requests a day', 'Team policies for every member', 'Admin console', 'Centralised billing'] },
];

export default function Billing() {
  const [loading, setLoading] = useState<string | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [currentPlan, setCurrentPlan] = useState('free');
  const [currency, setCurrency] = useState<'INR' | 'USD'>('INR');
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    Promise.all([api.get('/billing/history'), api.get('/auth/me')]).then(([h, u]) => {
      setHistory(h.data || []);
      setCurrentPlan(u.data?.plan || 'free');
    }).catch(() => undefined);
  }, [refresh]);

  const pay = async (planId: string) => {
    setLoading(planId);
    setNote(null);
    try {
      const res = await api.post('/billing/create-order', { plan: planId, currency });
      const { orderId, amount } = res.data as { orderId: string; amount: number };
      const Razorpay = (window as any).Razorpay;
      if (!Razorpay) throw new Error('Checkout did not load. Disable ad blockers for this page and try again.');
      const rzp = new Razorpay({
        key: (import.meta as any).env?.VITE_RAZORPAY_KEY,
        amount,
        currency,
        name: 'DevMind',
        description: `${PLANS.find((p) => p.id === planId)?.name} plan, monthly`,
        order_id: orderId,
        theme: { color: '#111214' },
        modal: { ondismiss: () => setLoading(null) },
        handler: async (r: any) => {
          try {
            const v = await api.post('/billing/verify', { razorpay_order_id: r.razorpay_order_id, razorpay_payment_id: r.razorpay_payment_id, razorpay_signature: r.razorpay_signature });
            setCurrentPlan(v.data?.plan || planId);
            setNote({ ok: true, text: `You're on ${String(v.data?.plan || planId).toUpperCase()}. Your new daily limit applies right away.` });
            setRefresh((n) => n + 1);
          } catch (e: any) {
            setNote({ ok: false, text: `Payment received but activation failed: ${e?.response?.data?.error || 'unknown error'}. Contact support@singhjitech.com with payment ID ${r.razorpay_payment_id}.` });
          } finally {
            setLoading(null);
          }
        },
      });
      rzp.open();
    } catch (e: any) {
      setNote({ ok: false, text: e?.response?.data?.error || e?.message || 'Could not start checkout. Try again.' });
      setLoading(null);
    }
  };

  return (
    <>
      <div className="up-head">
        <div>
          <h1>Plan & billing</h1>
          <p>You're on <b>{currentPlan.toUpperCase()}</b>. Upgrades apply instantly.</p>
        </div>
        <div className="up-seg" role="group" aria-label="Currency">
          <button className={currency === 'INR' ? 'on' : ''} onClick={() => setCurrency('INR')}>₹ INR</button>
          <button className={currency === 'USD' ? 'on' : ''} onClick={() => setCurrency('USD')}>$ USD</button>
        </div>
      </div>

      {note && <div className={`up-note ${note.ok ? 'ok' : 'err'}`} style={{ marginBottom: 14 }}>{note.text}</div>}

      <div className="up-plans">
        {PLANS.map((p) => {
          const cur = currentPlan === p.id;
          return (
            <div key={p.id} className={`up-plan${p.popular ? ' pop' : ''}${cur ? ' cur' : ''}`}>
              <div className="ph"><h3>{p.name}</h3>{cur ? <span className="up-pill ok">Current</span> : p.popular ? <span className="up-pill">Most used</span> : null}</div>
              <div className="pr">{currency === 'INR' ? `₹${p.inr}` : `$${p.usd.toFixed(2)}`}<span> /month</span></div>
              <p className="sub" style={{ margin: 0 }}>{p.desc}</p>
              <ul>{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
              <button className={p.popular && !cur ? 'primary-button' : 'secondary-button'} disabled={cur || Boolean(loading)} onClick={() => pay(p.id)}>
                {cur ? 'Current plan' : loading === p.id ? 'Opening checkout…' : `Upgrade to ${p.name}`}
              </button>
            </div>
          );
        })}
      </div>

      <div className="up-card" style={{ marginTop: 14 }}>
        <div className="up-card-h"><div><h2>Payment history</h2><div className="sub">{history.length} payment{history.length === 1 ? '' : 's'}</div></div></div>
        {history.length ? (
          <table className="up-table">
            <thead><tr><th>Plan</th><th>Amount</th><th>Payment ID</th><th>Date</th></tr></thead>
            <tbody>
              {history.map((h) => (
                <tr key={`${h.payment_id}-${h.created_at}`}>
                  <td><span className="up-pill">{String(h.plan).toUpperCase()}</span></td>
                  <td className="mono">{h.currency === 'USD' ? `$${(h.amount / 100).toFixed(2)}` : `₹${(h.amount / 100).toLocaleString('en-IN')}`}</td>
                  <td className="mono" style={{ color: 'var(--muted)' }}>{h.payment_id}</td>
                  <td>{new Date(h.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <div className="up-empty">No payments yet. You're on the free plan.</div>}
      </div>
    </>
  );
}
