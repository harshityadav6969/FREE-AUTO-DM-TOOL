// Single source of truth for plans, shared by the site, the app and the API.
export type PlanId = 'free' | 'pro' | 'founder';

export const FOUNDER_SEATS = 20;

/** Pro price per currency. INR is charged through Razorpay (UPI AutoPay, Indian cards, netbanking). */
export const PRO_PRICE = {
  INR: { amount: 9900, label: '₹99' },
  USD: { amount: 400, label: '$4' },
} as const;

export const PLANS: Record<
  PlanId,
  { name: string; price: string; period: string; dmsPerMonth: number; automations: number; accounts: number; blurb: string }
> = {
  free: {
    name: 'Free',
    price: '$0',
    period: 'forever',
    dmsPerMonth: 1000,
    automations: 3,
    accounts: 1,
    blurb: 'Try it on your next reel.',
  },
  pro: {
    name: 'Pro',
    price: '$4',
    period: 'per month',
    dmsPerMonth: Infinity,
    automations: Infinity,
    accounts: 3,
    blurb: 'Unlimited DMs. Every feature.',
  },
  founder: {
    name: 'Founding member',
    price: '$0',
    period: 'for life',
    dmsPerMonth: Infinity,
    automations: Infinity,
    accounts: 3,
    blurb: `Pro free forever for the first ${FOUNDER_SEATS} sign-ups.`,
  },
};

export function isUnlimited(plan: PlanId | undefined) {
  return plan === 'pro' || plan === 'founder';
}

export function limitsFor(plan: PlanId | undefined) {
  return PLANS[plan && plan in PLANS ? plan : 'free'];
}

export const ACCOUNT_LIMIT_MESSAGE = (plan: PlanId | undefined) =>
  isUnlimited(plan)
    ? `Your plan includes up to ${limitsFor(plan).accounts} Instagram accounts. Disconnect one before adding another.`
    : `The Free plan includes ${limitsFor('free').accounts} Instagram account. Upgrade to Pro to connect up to ${PLANS.pro.accounts}.`;
