import Stripe from "stripe";
import { getAdmin, firebaseProblem } from "./_lib/firebaseAdmin.js";
import { FOUNDER_SEATS, PRO_PRICE } from "../src/lib/plans.js";
import {
  razorpayKeys, planIdFor, createSubscription, cancelSubscription,
  verifyCheckoutSignature, verifyWebhookSignature, planForStatus, type Currency,
} from "./_lib/razorpay.js";

// One function for all billing so the project stays under Vercel Hobby's function limit.
//   GET  /api/billing?action=launch    -> { claimed, seats }
//   POST /api/billing?action=claim     -> grants a founding seat if any are left (Firebase ID token)
//   POST /api/billing?action=checkout&currency=INR|USD
//        -> USD with Stripe set up: Stripe Checkout URL; otherwise a Razorpay subscription to open in Razorpay Checkout
//   POST /api/billing?action=rz-verify  -> confirms a Razorpay Checkout payment (signature verified)
//   POST /api/billing?action=cancel     -> cancels a Razorpay subscription at the end of the month
//   POST /api/billing?action=portal     -> Stripe customer portal URL
//   POST /api/billing?action=webhook    -> Stripe events (signature verified)
//   POST /api/billing?action=rz-webhook -> Razorpay subscription events (signature verified)
export const config = { runtime: "nodejs", maxDuration: 20, api: { bodyParser: false } };

function send(res: any, status: number, body: unknown) {
  if (res && typeof res.status === "function") return res.status(status).json(body);
  return Response.json(body, { status });
}

async function rawBody(req: any): Promise<Buffer> {
  // Stripe signs the exact bytes, so never re-serialise a parsed body.
  if (Buffer.isBuffer(req.rawBody)) return req.rawBody;
  if (typeof req.text === "function") return Buffer.from(await req.text());
  if (req.readable !== false && typeof req[Symbol.asyncIterator] === "function") {
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    if (chunks.length) return Buffer.concat(chunks);
  }
  const b = req.body;
  return Buffer.isBuffer(b) ? b : Buffer.from(typeof b === "string" ? b : JSON.stringify(b ?? {}));
}

function header(req: any, name: string) {
  if (typeof req.headers?.get === "function") return req.headers.get(name) || "";
  return String(req.headers?.[name] || "");
}

function origin(req: any) {
  const env = process.env.APP_URL || process.env.FRONTEND_URL;
  if (env) return env.replace(/\/$/, "");
  const host = header(req, "x-forwarded-host") || header(req, "host");
  return `${host.startsWith("localhost") ? "http" : "https"}://${host}`;
}

async function uidFrom(req: any, admin: any) {
  const auth = header(req, "authorization");
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return null;
  try {
    return await admin.auth().verifyIdToken(token);
  } catch {
    return null;
  }
}

/**
 * Founding members who still exist. A founder whose sign-in was deleted in Firebase Authentication
 * gives the seat back, so the "x of 20 left" count stays true.
 */
async function countFounders(db: any, admin: any) {
  const snap = await db.collection("billing").where("plan", "==", "founder").get();
  if (snap.empty) return 0;
  const found = await admin.auth().getUsers(snap.docs.map((d: any) => ({ uid: d.id })));
  const gone = new Set((found.notFound || []).map((u: any) => u.uid));
  if (gone.size) {
    const batch = db.batch();
    for (const d of snap.docs) {
      if (!gone.has(d.id)) continue;
      batch.set(d.ref, { plan: "free", founderSeat: null, founderReleased: new Date().toISOString() }, { merge: true });
    }
    await batch.commit();
  }
  const live = snap.size - gone.size;
  await db.doc("meta/launch").set({ founders: live }, { merge: true });
  return live;
}

function stripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  return key ? new Stripe(key) : null;
}

/**
 * Billing state lives in billing/{uid}, which clients can never write (Firestore rules deny it).
 * A display copy of the plan is mirrored onto users/{uid}; nothing on the server trusts that copy.
 */
const MIRROR = ["plan", "planStatus", "founderSeat", "cancelAtPeriodEnd", "planUpdatedAt", "provider", "currency"];
function mirrorOf(data: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(data).filter(([k]) => MIRROR.includes(k)));
}
async function saveBilling(db: any, uid: string, data: Record<string, unknown>) {
  const batch = db.batch();
  batch.set(db.doc(`billing/${uid}`), data, { merge: true });
  const mirror = mirrorOf(data);
  if (Object.keys(mirror).length) batch.set(db.doc(`users/${uid}`), mirror, { merge: true });
  await batch.commit();
}

async function setPlanForCustomer(db: any, customerId: string, data: Record<string, unknown>) {
  const snap = await db.collection("billing").where("stripeCustomerId", "==", customerId).limit(1).get();
  if (snap.empty) return;
  const doc = snap.docs[0];
  // Founding members keep their lifetime plan whatever Stripe says.
  const next = doc.get("plan") === "founder" ? { ...data, plan: "founder" } : data;
  await saveBilling(db, doc.id, next);
}

export default async function handler(req: any, res?: any) {
  try {
    return await route(req, res);
  } catch (error) {
    console.log("[billing] failed", error instanceof Error ? error.message : error);
    return send(res, 500, { error: firebaseProblem(error) });
  }
}

async function route(req: any, res?: any) {
  const url = new URL(String(req.url || ""), "https://localhost");
  const action = String(req.query?.action || url.searchParams.get("action") || "");
  const admin = getAdmin();
  const db = admin?.firestore();

  if (action === "launch") {
    if (!db) return send(res, 200, { claimed: null, seats: FOUNDER_SEATS });
    const claimed = await countFounders(db, admin);
    return send(res, 200, { claimed, seats: FOUNDER_SEATS });
  }

  if (req.method !== "POST") return send(res, 405, { error: "Method not allowed" });

  if (action === "rz-webhook") {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!secret || !db) return send(res, 503, { error: "Razorpay webhook is not configured" });
    const raw = await rawBody(req);
    if (!verifyWebhookSignature(raw, header(req, "x-razorpay-signature"), secret)) {
      console.log("[billing] bad razorpay signature");
      return send(res, 400, { error: "Invalid signature" });
    }
    let event: any;
    try { event = JSON.parse(raw.toString("utf8")); } catch { return send(res, 400, { error: "Bad payload" }); }
    const sub = event?.payload?.subscription?.entity;
    if (sub?.id) {
      let uid = String(sub.notes?.uid || "");
      if (!uid) {
        const snap = await db.collection("billing").where("rzSubscriptionId", "==", sub.id).limit(1).get();
        if (!snap.empty) uid = snap.docs[0].id;
      }
      if (uid) {
        const bill = await db.doc(`billing/${uid}`).get();
        // Ignore events from an older subscription the user has since replaced.
        if (!bill.get("rzSubscriptionId") || bill.get("rzSubscriptionId") === sub.id) {
          const status = String(sub.status || "");
          const next = planForStatus(status);
          const data: Record<string, unknown> = { rzSubscriptionId: sub.id, rzStatus: status, planUpdatedAt: new Date().toISOString() };
          if (next) {
            data.plan = bill.get("plan") === "founder" ? "founder" : next;
            data.planStatus = status === "pending" ? "past_due" : next === "pro" ? "active" : status;
            data.provider = "razorpay";
            if (next === "free") data.cancelAtPeriodEnd = false;
          }
          await saveBilling(db, uid, data);
        }
      }
    }
    return send(res, 200, { received: true });
  }

  if (action === "webhook") {
    const s = stripe();
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!s || !secret || !db) return send(res, 503, { error: "Billing is not configured" });
    let event: Stripe.Event;
    try {
      event = s.webhooks.constructEvent(await rawBody(req), header(req, "stripe-signature"), secret);
    } catch (error) {
      console.log("[billing] bad signature", error instanceof Error ? error.message : error);
      return send(res, 400, { error: "Invalid signature" });
    }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const uid = session.client_reference_id;
      if (uid) {
        const current = await db.doc(`billing/${uid}`).get();
        await saveBilling(db, uid, {
          stripeCustomerId: String(session.customer || ""),
          stripeSubscriptionId: String(session.subscription || ""),
          plan: current.get("plan") === "founder" ? "founder" : "pro",
          planStatus: "active",
          provider: "stripe",
          currency: "USD",
          planUpdatedAt: new Date().toISOString(),
        });
      }
    } else if (event.type.startsWith("customer.subscription.")) {
      const sub = event.data.object as Stripe.Subscription;
      const live = ["active", "trialing", "past_due"].includes(sub.status) && event.type !== "customer.subscription.deleted";
      await setPlanForCustomer(db, String(sub.customer), {
        plan: live ? "pro" : "free",
        planStatus: sub.status,
        stripeSubscriptionId: sub.id,
        cancelAtPeriodEnd: Boolean(sub.cancel_at_period_end),
        planUpdatedAt: new Date().toISOString(),
      });
    }
    return send(res, 200, { received: true });
  }

  if (!admin || !db) return send(res, 503, { error: "Server is missing FIREBASE_SERVICE_ACCOUNT" });
  const decoded = await uidFrom(req, admin);
  if (!decoded) return send(res, 401, { error: "Sign in first" });
  const billRef = db.doc(`billing/${decoded.uid}`);
  const userRef = db.doc(`users/${decoded.uid}`);

  if (action === "claim") {
    // Email sign-ups must verify their address first, so throwaway emails can't take the founding seats.
    if (!decoded.email_verified) return send(res, 200, { plan: "free", needsVerification: true });
    const result = await db.runTransaction(async (tx: any) => {
      const launchRef = db.doc("meta/launch");
      const [bill, founders] = await Promise.all([tx.get(billRef), tx.get(db.collection("billing").where("plan", "==", "founder"))]);
      const claimedNow = founders.size;
      if (bill.get("plan") === "founder") return { plan: "founder", claimed: claimedNow };
      if (bill.get("founderChecked")) return { plan: bill.get("plan") || "free", claimed: claimedNow };
      if (claimedNow >= FOUNDER_SEATS) {
        tx.set(billRef, { founderChecked: true }, { merge: true });
        return { plan: bill.get("plan") || "free", claimed: claimedNow };
      }
      const seat = claimedNow + 1;
      const data = { plan: "founder", founderSeat: seat, founderChecked: true, planUpdatedAt: new Date().toISOString() };
      tx.set(launchRef, { founders: seat }, { merge: true });
      tx.set(billRef, data, { merge: true });
      tx.set(userRef, mirrorOf(data), { merge: true });
      return { plan: "founder", seat, claimed: seat };
    });
    return send(res, 200, result);
  }

  if (action === "checkout") {
    const currency: Currency = String(req.query?.currency || url.searchParams.get("currency") || "") === "INR" ? "INR" : "USD";
    const bill = await billRef.get();
    if (bill.get("plan") === "founder") return send(res, 400, { error: "You already have Pro for life" });
    if (bill.get("plan") === "pro") return send(res, 400, { error: "You already have Pro" });
    const s = stripe();

    if (currency === "USD" && s) {
      let customer = String(bill.get("stripeCustomerId") || "");
      if (!customer) {
        const c = await s.customers.create({ email: decoded.email || undefined, metadata: { uid: decoded.uid } });
        customer = c.id;
        await billRef.set({ stripeCustomerId: customer }, { merge: true });
      }
      const priceId = process.env.STRIPE_PRICE_ID;
      const session = await s.checkout.sessions.create({
        mode: "subscription",
        customer,
        client_reference_id: decoded.uid,
        allow_promotion_codes: true,
        line_items: [
          priceId
            ? { price: priceId, quantity: 1 }
            : {
                quantity: 1,
                price_data: {
                  currency: "usd",
                  unit_amount: 400,
                  recurring: { interval: "month" },
                  product_data: { name: "Murmur Pro: unlimited DMs" },
                },
              },
        ],
        success_url: `${origin(req)}/billing?success=1`,
        cancel_url: `${origin(req)}/billing?canceled=1`,
      });
      return send(res, 200, { url: session.url });
    }

    const keys = razorpayKeys();
    if (!keys) return send(res, 503, { error: "Payments are not set up yet (Razorpay keys missing)" });
    const price = PRO_PRICE[currency];
    try {
      const planId = await planIdFor(db, currency, price.amount);
      const sub = await createSubscription(planId, decoded.uid);
      await billRef.set({ rzSubscriptionId: sub.id, rzStatus: sub.status, currency }, { merge: true });
      return send(res, 200, { razorpay: { key: keys.keyId, subscriptionId: sub.id, currency, price: price.label } });
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Razorpay error";
      console.log("[billing] razorpay checkout", msg);
      const hint = currency === "USD" ? " International cards may not be switched on for this Razorpay account yet; try paying in ₹." : "";
      return send(res, 502, { error: msg + hint });
    }
  }

  if (action === "rz-verify") {
    const keys = razorpayKeys();
    if (!keys) return send(res, 503, { error: "Razorpay is not set up" });
    let body: any = {};
    try { body = JSON.parse((await rawBody(req)).toString("utf8") || "{}"); } catch { /* empty */ }
    const paymentId = String(body.razorpay_payment_id || "");
    const subId = String(body.razorpay_subscription_id || "");
    const bill = await billRef.get();
    if (!paymentId || !subId || subId !== bill.get("rzSubscriptionId")) return send(res, 400, { error: "Unknown subscription" });
    if (!verifyCheckoutSignature(paymentId, subId, String(body.razorpay_signature || ""), keys.keySecret)) {
      return send(res, 400, { error: "Payment could not be verified" });
    }
    await saveBilling(db, decoded.uid, {
      plan: bill.get("plan") === "founder" ? "founder" : "pro",
      planStatus: "active",
      provider: "razorpay",
      currency: bill.get("currency") || "INR",
      cancelAtPeriodEnd: false,
      planUpdatedAt: new Date().toISOString(),
    });
    return send(res, 200, { plan: "pro" });
  }

  if (action === "cancel") {
    const bill = await billRef.get();
    const subId = String(bill.get("rzSubscriptionId") || "");
    if (bill.get("provider") !== "razorpay" || !subId) return send(res, 400, { error: "No UPI subscription to cancel" });
    try {
      await cancelSubscription(subId);
    } catch (error) {
      return send(res, 502, { error: error instanceof Error ? error.message : "Could not cancel" });
    }
    await saveBilling(db, decoded.uid, { cancelAtPeriodEnd: true, planUpdatedAt: new Date().toISOString() });
    return send(res, 200, { ok: true });
  }

  const s = stripe();
  if (!s) return send(res, 503, { error: "Payments are not set up yet (STRIPE_SECRET_KEY missing)" });

  if (action === "portal") {
    const bill = await billRef.get();
    const customer = String(bill.get("stripeCustomerId") || "");
    if (!customer) return send(res, 400, { error: "No subscription yet" });
    const portal = await s.billingPortal.sessions.create({ customer, return_url: `${origin(req)}/billing` });
    return send(res, 200, { url: portal.url });
  }

  return send(res, 400, { error: "Unknown action" });
}
