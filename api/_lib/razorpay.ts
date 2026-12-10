import { createHmac, timingSafeEqual } from "node:crypto";

// Razorpay over plain REST (no SDK): UPI AutoPay, Indian cards/netbanking in INR,
// and international cards in USD when the account has international payments switched on.

export type Currency = "INR" | "USD";

export function razorpayKeys() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  return keyId && keySecret ? { keyId, keySecret } : null;
}

export class RazorpayError extends Error {}

export async function rzApi(path: string, body?: Record<string, unknown>) {
  const keys = razorpayKeys();
  if (!keys) throw new RazorpayError("Razorpay is not set up yet (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET missing)");
  const res = await fetch(`https://api.razorpay.com/v1${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Basic ${Buffer.from(`${keys.keyId}:${keys.keySecret}`).toString("base64")}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data: any = await res.json().catch(() => ({}));
  if (!res.ok) throw new RazorpayError(data?.error?.description || `Razorpay request failed (${res.status})`);
  return data;
}

/** Plan id for this price: from env, else the one we created earlier, else create it now. */
export async function planIdFor(db: any, currency: Currency, amount: number) {
  const fromEnv = process.env[`RAZORPAY_PLAN_ID_${currency}`];
  if (fromEnv) return fromEnv;
  // Test and live mode have separate plans, so remember them separately.
  const mode = razorpayKeys()?.keyId.startsWith("rzp_live_") ? "live" : "test";
  const key = `plan_${mode}_${currency}_${amount}`;
  const ref = db.doc("meta/razorpay");
  const saved = (await ref.get()).get(key);
  if (saved) return String(saved);
  const plan = await rzApi("/plans", {
    period: "monthly",
    interval: 1,
    item: { name: "Murmur Pro", amount, currency, description: "Unlimited Instagram comment-to-DM automations" },
    notes: { app: "murmur" },
  });
  await ref.set({ [key]: plan.id }, { merge: true });
  return String(plan.id);
}

export async function createSubscription(planId: string, uid: string) {
  return rzApi("/subscriptions", {
    plan_id: planId,
    total_count: 60, // monthly for up to 5 years; cancel anytime
    quantity: 1,
    customer_notify: 1,
    notes: { uid },
  });
}

export async function cancelSubscription(id: string) {
  return rzApi(`/subscriptions/${encodeURIComponent(id)}/cancel`, { cancel_at_cycle_end: 1 });
}

function safeEqualHex(expected: string, given: string) {
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(String(given || ""), "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Checkout handler signature: HMAC-SHA256(payment_id + "|" + subscription_id, key secret). */
export function verifyCheckoutSignature(paymentId: string, subscriptionId: string, signature: string, keySecret: string) {
  const expected = createHmac("sha256", keySecret).update(`${paymentId}|${subscriptionId}`).digest("hex");
  return safeEqualHex(expected, signature);
}

/** Webhook signature: HMAC-SHA256(raw body, webhook secret). */
export function verifyWebhookSignature(raw: Buffer, signature: string, secret: string) {
  const expected = createHmac("sha256", secret).update(raw).digest("hex");
  return safeEqualHex(expected, signature);
}

/** What a Razorpay subscription status means for the user's plan. */
export function planForStatus(status: string): "pro" | "free" | null {
  if (status === "active" || status === "pending") return "pro"; // pending = renewal retrying
  if (["halted", "cancelled", "completed", "expired", "paused"].includes(status)) return "free";
  return null; // created / authenticated: no change yet
}
