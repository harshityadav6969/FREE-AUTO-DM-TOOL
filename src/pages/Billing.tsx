import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, Crown, Loader2, Sparkles } from 'lucide-react';
import { usePlan, startCheckout, openBillingPortal, cancelUpiSubscription, guessCurrency } from '../lib/billing';
import { PLANS, PRO_PRICE, isUnlimited, limitsFor } from '../lib/plans';
import { useMonthlyUsage } from '../components/Layout';

export default function Billing() {
  const { plan, planStatus, founderSeat, cancelAtPeriodEnd, provider, currency: paidIn, loading } = usePlan();
  const [currency, setCurrency] = useState<'INR' | 'USD'>(guessCurrency);
  const [paid, setPaid] = useState(false);
  const dms = useMonthlyUsage();
  const [params] = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setErr('');
    try { await fn(); } catch (e) { setErr(e instanceof Error ? e.message : 'Something went wrong'); }
    setBusy(false);
  };
  const upgrade = () => run(async () => { if (await startCheckout(currency)) setPaid(true); });
  const cancelRenewal = () => {
    if (!window.confirm('Cancel your renewal? You keep Pro until the end of this billing month.')) return;
    run(cancelUpiSubscription);
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-violet-2">Plan & billing</p>
        <h1 className="mt-1 font-display text-5xl leading-none">Your plan</h1>
      </div>

      {(params.get('success') || paid) && <p className="rounded-2xl border border-mint/30 bg-mint/10 p-4 text-sm">Payment received, welcome to Pro! If it still says Free, give it a few seconds.</p>}
      {params.get('canceled') && <p className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-muted">Checkout canceled. Nothing was charged.</p>}

      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <div className="rounded-[2rem] p-8 glass glow-edge">
          {loading ? <Loader2 className="size-6 animate-spin text-muted" /> : (
            <>
              <p className="flex items-center gap-2 text-sm text-muted">
                {plan === 'founder' ? <Crown className="size-4 text-peach" /> : <Sparkles className="size-4 text-violet-2" />} Current plan
              </p>
              <p className="mt-2 font-display text-6xl">{PLANS[plan].name}</p>
              <p className="mt-2 text-muted">
                {plan === 'founder' && `Founding member #${founderSeat ?? ''}: Pro features, free for life.`}
                {plan === 'pro' && `${PRO_PRICE[paidIn === 'INR' ? 'INR' : 'USD'].label}/month · ${planStatus || 'active'}${cancelAtPeriodEnd ? ' · renewal cancelled, Pro until the month ends' : ''}`}
                {plan === 'free' && `${limitsFor('free').automations} automations · ${limitsFor('free').dmsPerMonth.toLocaleString('en-US')} DMs a month · ${limitsFor('free').accounts} Instagram account`}
              </p>
              <div className="mt-8">
                <div className="mb-2 flex justify-between text-sm"><span className="text-muted">DMs this month</span><span>{isUnlimited(plan) ? `${dms} · unlimited` : `${dms} / ${limitsFor(plan).dmsPerMonth}`}</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-gradient-to-r from-violet to-coral" style={{ width: `${isUnlimited(plan) ? 100 : Math.min(100, (dms / limitsFor(plan).dmsPerMonth) * 100)}%` }} />
                </div>
              </div>
              {plan === 'pro' && provider !== 'razorpay' && (
                <button onClick={() => run(openBillingPortal)} disabled={busy} className="btn-ghost mt-8">
                  {busy && <Loader2 className="size-4 animate-spin" />} Manage subscription
                </button>
              )}
              {plan === 'pro' && provider === 'razorpay' && !cancelAtPeriodEnd && (
                <button onClick={cancelRenewal} disabled={busy} className="btn-ghost mt-8">
                  {busy && <Loader2 className="size-4 animate-spin" />} Cancel renewal
                </button>
              )}
            </>
          )}
        </div>

        {plan === 'free' && !loading && (
          <div className="flex flex-col rounded-[2rem] p-8" style={{ background: 'linear-gradient(170deg,rgba(214,41,118,.22),rgba(255,59,47,.1))' }}>
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-muted">Pro</p>
              <div className="flex rounded-full bg-black/30 p-1 text-xs" role="tablist" aria-label="Currency">
                {(['INR', 'USD'] as const).map((c) => (
                  <button
                    key={c}
                    role="tab"
                    aria-selected={currency === c}
                    onClick={() => setCurrency(c)}
                    className={`rounded-full px-3 py-1.5 transition ${currency === c ? 'bg-white text-black' : 'text-muted hover:text-ink'}`}
                  >
                    {c === 'INR' ? '₹ India · UPI' : '$ International'}
                  </button>
                ))}
              </div>
            </div>
            <p className="mt-2 flex items-baseline gap-2"><span className="font-display text-6xl">{PRO_PRICE[currency].label}</span><span className="text-faint">/ month</span></p>
            <p className="mt-2 text-xs text-muted">
              {currency === 'INR'
                ? 'UPI AutoPay (GPay, PhonePe, Paytm), Indian cards or netbanking. Approve once, renews monthly.'
                : 'Visa, Mastercard or Amex from any country. Renews monthly.'}
            </p>
            <ul className="mt-6 flex-1 space-y-3 text-sm">
              {['Unlimited automations', 'Unlimited DMs', 'Any-word triggers & rotating replies', `${PLANS.pro.accounts} Instagram accounts`, 'Cancel anytime'].map((f) => (
                <li key={f} className="flex items-center gap-2.5"><Check className="size-4 text-mint" /> {f}</li>
              ))}
            </ul>
            <button onClick={upgrade} disabled={busy} className="btn-primary mt-8 w-full">
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
              {currency === 'INR' ? `Pay ${PRO_PRICE.INR.label}/mo with UPI` : `Upgrade for ${PRO_PRICE.USD.label}/mo`}
            </button>
          </div>
        )}
      </div>
      {err && <p className="text-sm text-coral">{err}</p>}
    </div>
  );
}
