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
          loading: false,
        });
      },
      () => setState((s) => ({ ...s, loading: false }))
    );
  }, [user]);
  return state;
}

async function call(action: string) {
  const token = await auth.currentUser?.getIdToken();
  const res = await fetch(`/api/billing?action=${action}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token || ''}` },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const claimFounderSeat = () => call('claim');

export async function startCheckout() {
  const { url } = await call('checkout');
  if (url) window.location.href = url;
}

export async function openBillingPortal() {
  const { url } = await call('portal');
  if (url) window.location.href = url;
}
