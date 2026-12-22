import { useEffect, useState } from 'react';
import api from '../hooks/useApi';

const PLANS = [
  { id: 'solo', name: 'Solo', inr: 799, usd: 9.99, desc: 'For one developer shipping every day.', features: ['100 requests a day', 'Agent mode with checkpoints', 'Client-to-code proposals', 'Hindi and Hinglish replies, voice input'] },
  { id: 'pro', name: 'Pro', inr: 1699, usd: 19.99, popular: true, desc: 'Heavy agent use across large codebases.', features: ['500 requests a day', 'Everything in Solo', 'Twice the monthly AI allowance', 'Priority support'] },
  { id: 'team', name: 'Team', inr: 1399, usd: 15.99, desc: 'Shared team policies and an admin console.', features: ['Price per seat', 'Shared rules and policies for every member', 'Admin console', 'Centralised billing'] },
];

export default function Billing() {
  const [loading, setLoading] = useState<string | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [currentPlan, setCurrentPlan] = useState('free');
  const [currency, setCurrency] = useState<'INR' | 'USD'>('INR');
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [quota, setQuota] = useState<any>(null);

  const [autoPlan] = useState(() => {
    const p = new URLSearchParams(window.location.search).get('plan');
    return p && ['solo', 'pro', 'team'].includes(p) ? p : null;
  });
  const [autoStarted, setAutoStarted] = useState(false);

  useEffect(() => {
    Promise.all([api.get('/billing/history'), api.get('/auth/validate')]).then(([h, u]) => {
      setHistory(h.data || []);
      setCurrentPlan(u.data?.plan || 'free');
      setQuota(u.data);
    }).catch(() => undefined);
  }, [refresh]);

  // Opened from the editor's Upgrade button: start checkout for that plan straight away.
  useEffect(() => {
    if (!autoPlan || autoStarted || !quota) return;
    setAutoStarted(true);
    window.history.replaceState(null, '', '/billing');
    if (currentPlan === autoPlan && quota.planExpiresAt) { setNote({ ok: true, text: `You're already on ${autoPlan[0].toUpperCase() + autoPlan.slice(1)}. Paying again adds 30 days.` }); return; }
    void pay(autoPlan);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlan, autoStarted, quota, currentPlan]);

  const pay = async (planId: string) => {
    setLoading(planId);
    setNote(null);
    try {
      const res = await api.post('/billing/create-order', { plan: planId, currency });
      const { orderId, amount, keyId } = res.data as { orderId: string; amount: number; keyId?: string };
      const Razorpay = (window as any).Razorpay;
      if (!Razorpay) throw new Error('Checkout did not load. Disable ad blockers for this page and try again.');
      const rzp = new Razorpay({
        key: keyId || (import.meta as any).env?.VITE_RAZORPAY_KEY,
        amount,
        currency,
        name: 'SinghJi Tech · DevMind',
        description: `${PLANS.find((p) => p.id === planId)?.name} plan, monthly`,
        order_id: orderId,
        theme: { color: '#3b82f6' },
        modal: { ondismiss: () => setLoading(null) },
        handler: async (r: any) => {
          try {
            const v = await api.post('/billing/verify', { razorpay_order_id: r.razorpay_order_id, razorpay_payment_id: r.razorpay_payment_id, razorpay_signature: r.razorpay_signature });
            setCurrentPlan(v.data?.plan || planId);
            setNote({ ok: true, text: `You're on ${String(v.data?.plan || planId).toUpperCase()}. It runs for 30 days, and paying again adds another 30. If you came from your editor, go back to it: your new plan is already there.` });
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
      <div className="ws-title-row">
        <h1 className="ws-title">Usage & billing</h1>
        <div className="seg" role="group" aria-label="Currency">
          <button className={currency === 'INR' ? 'on' : ''} onClick={() => setCurrency('INR')}>₹ INR</button>
          <button className={currency === 'USD' ? 'on' : ''} onClick={() => setCurrency('USD')}>$ USD</button>
        </div>
      </div>
      <p className="ws-lead">
        You're on <b>{currentPlan.toUpperCase()}</b>
        {quota?.planExpiresAt && currentPlan !== 'free' ? <> until <b>{new Date(quota.planExpiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</b></> : null}. Upgrades apply instantly.
      </p>
      {quota && (
        <div className="ws-grid g3" style={{ marginBottom: 20 }}>
          <div className="card"><div className="meta">Requests today</div><b style={{ fontSize: 22 }}>{quota.used} of {quota.limit}</b></div>
          <div className="card"><div className="meta">AI allowance used this month</div><b style={{ fontSize: 22 }}>{quota.aiBudgetUsedPct}%</b></div>
          <div className="card"><div className="meta">Status</div><b style={{ fontSize: 22 }}>{quota.limitReason === 'monthly' ? 'Monthly allowance used' : quota.limitReason === 'daily' ? 'Daily limit reached' : 'Active'}</b></div>
        </div>
      )}

      {note && <div className={`note ${note.ok ? 'ok' : 'err'}`}>{note.text}</div>}

      <div className="ws-grid g3">
        {PLANS.map((p) => {
          const cur = currentPlan === p.id;
          return (
            <div key={p.id} className={`plan-card${p.popular ? ' pop' : ''}${cur ? ' cur' : ''}`}>
              <div className="ph"><b>{p.name}</b>{cur ? <span className="tag ok">Current</span> : p.popular ? <span className="tag blue">Most used</span> : null}</div>
              <div className="pr">{currency === 'INR' ? `₹${p.inr.toLocaleString('en-IN')}` : `$${p.usd.toFixed(2)}`}<span> /month</span></div>
              <p className="meta" style={{ margin: 0 }}>{p.desc}</p>
              <ul>{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
              <button className={p.popular && !cur ? 'pill-btn' : 'pill-btn dark'} disabled={cur || Boolean(loading)} onClick={() => pay(p.id)}>
                {cur ? 'Current plan' : loading === p.id ? 'Opening checkout…' : `Upgrade to ${p.name}`}
              </button>
            </div>
          );
        })}
      </div>

      <div className="card">
        <div className="card-h"><div className="t"><b>Payment history</b><span>{history.length} payment{history.length === 1 ? '' : 's'}</span></div></div>
        {history.length ? (
          <table className="tbl">
            <thead><tr><th>Plan</th><th>Amount</th><th>Payment ID</th><th>Date</th></tr></thead>
            <tbody>
              {history.map((h) => (
                <tr key={`${h.payment_id}-${h.created_at}`}>
                  <td><span className="tag">{String(h.plan).toUpperCase()}</span></td>
                  <td className="mono">{h.currency === 'USD' ? `$${(h.amount / 100).toFixed(2)}` : `₹${(h.amount / 100).toLocaleString('en-IN')}`}</td>
                  <td className="mono" style={{ color: 'var(--muted)' }}>{h.payment_id}</td>
                  <td>{new Date(h.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <div className="empty">No payments yet. You're on the free plan.</div>}
      </div>
      <p className="meta">Each plan includes a fair-use monthly AI allowance, so heavy automated use can't run up cost. Normal daily coding stays well inside it. Plans are paid monthly; nothing renews automatically.</p>
    </>
  );
}
