import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, Crown, Loader2, Sparkles } from 'lucide-react';
import { usePlan, startCheckout, openBillingPortal } from '../lib/billing';
import { PLANS, isUnlimited, limitsFor } from '../lib/plans';
import { useMonthlyUsage } from '../components/Layout';

export default function Billing() {
  const { plan, planStatus, founderSeat, cancelAtPeriodEnd, loading } = usePlan();
  const dms = useMonthlyUsage();
  const [params] = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setErr('');
    try { await fn(); } catch (e) { setErr(e instanceof Error ? e.message : 'Something went wrong'); setBusy(false); }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-violet-2">Plan & billing</p>
        <h1 className="mt-1 font-display text-5xl leading-none">Your plan</h1>
      </div>

      {params.get('success') && <p className="rounded-2xl border border-mint/30 bg-mint/10 p-4 text-sm">Payment received. Pro unlocks as soon as Stripe confirms (usually a few seconds).</p>}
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
                {plan === 'pro' && `$4/month · ${planStatus || 'active'}${cancelAtPeriodEnd ? ' · cancels at period end' : ''}`}
                {plan === 'free' && `${limitsFor('free').automations} automations · ${limitsFor('free').dmsPerMonth} DMs a month`}
              </p>
              <div className="mt-8">
                <div className="mb-2 flex justify-between text-sm"><span className="text-muted">DMs this month</span><span>{isUnlimited(plan) ? `${dms} · unlimited` : `${dms} / ${limitsFor(plan).dmsPerMonth}`}</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-gradient-to-r from-violet to-coral" style={{ width: `${isUnlimited(plan) ? 100 : Math.min(100, (dms / limitsFor(plan).dmsPerMonth) * 100)}%` }} />
                </div>
              </div>
              {plan === 'pro' && (
                <button onClick={() => run(openBillingPortal)} disabled={busy} className="btn-ghost mt-8">
                  {busy && <Loader2 className="size-4 animate-spin" />} Manage subscription
                </button>
              )}
            </>
          )}
        </div>

        {plan === 'free' && !loading && (
          <div className="flex flex-col rounded-[2rem] p-8" style={{ background: 'linear-gradient(170deg,rgba(139,108,255,.22),rgba(255,107,74,.1))' }}>
            <p className="text-sm text-muted">Pro</p>
            <p className="mt-2 flex items-baseline gap-2"><span className="font-display text-6xl">$4</span><span className="text-faint">/ month</span></p>
            <ul className="mt-6 flex-1 space-y-3 text-sm">
              {['Unlimited automations', 'Unlimited DMs', 'Any-word triggers & rotating replies', `${PLANS.pro.accounts} Instagram accounts`, 'Cancel anytime'].map((f) => (
                <li key={f} className="flex items-center gap-2.5"><Check className="size-4 text-mint" /> {f}</li>
              ))}
            </ul>
            <button onClick={() => run(startCheckout)} disabled={busy} className="btn-primary mt-8 w-full">
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />} Upgrade with Stripe
            </button>
          </div>
        )}
      </div>
      {err && <p className="text-sm text-coral">{err}</p>}
    </div>
  );
}
