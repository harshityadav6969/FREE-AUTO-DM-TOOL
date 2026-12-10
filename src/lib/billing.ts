import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from './firebase';
import { useAuth } from './AuthContext';
import type { PlanId } from './plans';

export type PlanState = {
  plan: PlanId;
  planStatus?: string;
  founderSeat?: number;
  cancelAtPeriodEnd?: boolean;
  provider?: 'stripe' | 'razorpay';
  currency?: 'INR' | 'USD';
  loading: boolean;
};

/** Live plan for the signed-in user (written only by the server). */
export function usePlan(): PlanState {
  const { user } = useAuth();
  const [state, setState] = useState<PlanState>({ plan: 'free', loading: true });
  useEffect(() => {
    if (!user) return;
    return onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        const d = snap.data() || {};
        setState({
          plan: (['free', 'pro', 'founder'].includes(d.plan) ? d.plan : 'free') as PlanId,
          planStatus: d.planStatus,
          founderSeat: d.founderSeat,
          cancelAtPeriodEnd: d.cancelAtPeriodEnd,
          provider: d.provider,
          currency: d.currency,
          loading: false,
        });
      },
      () => setState((s) => ({ ...s, loading: false }))
    );
  }, [user]);
  return state;
}

async function call(action: string, body?: unknown) {
  const token = await auth.currentUser?.getIdToken();
  const res = await fetch(`/api/billing?action=${action}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token || ''}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const claimFounderSeat = () => call('claim');

/** Indian visitors see rupees (UPI) first; everyone else sees dollars. */
export function guessCurrency(): 'INR' | 'USD' {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta') return 'INR';
  } catch { /* ignore */ }
  return 'USD';
}

let razorpayScript: Promise<void> | null = null;
function loadRazorpay() {
  if ((window as any).Razorpay) return Promise.resolve();
  razorpayScript ??= new Promise<void>((resolve, reject) => {
    const el = document.createElement('script');
    el.src = 'https://checkout.razorpay.com/v1/checkout.js';
    el.onload = () => resolve();
    el.onerror = () => { razorpayScript = null; reject(new Error('Could not load Razorpay. Check your connection and try again.')); };
    document.head.appendChild(el);
  });
  return razorpayScript;
}

/**
 * Starts Pro. Dollars go to Stripe Checkout when it is set up; rupees (UPI AutoPay, cards, netbanking)
 * and the fallback for dollars open Razorpay Checkout on the page.
 * Resolves true when paid, false when the person closed the checkout.
 */
export async function startCheckout(currency: 'INR' | 'USD'): Promise<boolean> {
  const data = await call(`checkout&currency=${currency}`);
  if (data.url) {
    window.location.href = data.url;
    return new Promise<boolean>(() => {}); // leaving the page
  }
  const rz = data.razorpay as { key: string; subscriptionId: string } | undefined;
  if (!rz) throw new Error('Checkout is not available right now');
  await loadRazorpay();
  const user = auth.currentUser;
  return new Promise<boolean>((resolve, reject) => {
    const checkout = new (window as any).Razorpay({
      key: rz.key,
      subscription_id: rz.subscriptionId,
      name: 'Murmur',
      description: 'Pro · unlimited DMs, monthly',
      prefill: { name: user?.displayName || '', email: user?.email || '' },
      theme: { color: '#D62976' },
      handler: async (resp: Record<string, string>) => {
        try {
          await call('rz-verify', resp);
          resolve(true);
        } catch (e) {
          reject(e);
        }
      },
      modal: { ondismiss: () => resolve(false) },
    });
    checkout.on?.('payment.failed', (r: any) => reject(new Error(r?.error?.description || 'Payment failed')));
    checkout.open();
  });
}

export async function openBillingPortal() {
  const { url } = await call('portal');
  if (url) window.location.href = url;
}

/** Razorpay has no customer portal: cancel renewal from here (Pro stays until the month ends). */
export const cancelUpiSubscription = () => call('cancel');
