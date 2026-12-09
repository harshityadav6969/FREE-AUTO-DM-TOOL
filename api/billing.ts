import Stripe from "stripe";
import { getAdmin } from "./_lib/firebaseAdmin.js";
import { FOUNDER_SEATS } from "../src/lib/plans.js";

// One function for all billing so the project stays under Vercel Hobby's function limit.
//   GET  /api/billing?action=launch    -> { claimed, seats }
//   POST /api/billing?action=claim     -> grants a founding seat if any are left (Firebase ID token)
//   POST /api/billing?action=checkout  -> Stripe Checkout URL for Pro ($4/mo)
//   POST /api/billing?action=portal    -> Stripe customer portal URL
//   POST /api/billing?action=webhook   -> Stripe events (signature verified)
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

function stripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  return key ? new Stripe(key) : null;
}

async function setPlanForCustomer(db: any, customerId: string, data: Record<string, unknown>) {
  const snap = await db.collection("users").where("stripeCustomerId", "==", customerId).limit(1).get();
  if (snap.empty) return;
  const doc = snap.docs[0];
  // Founding members keep their lifetime plan whatever Stripe says.
  if (doc.get("plan") === "founder") return doc.ref.set({ ...data, plan: "founder" }, { merge: true });
  await doc.ref.set(data, { merge: true });
}

export default async function handler(req: any, res?: any) {
  const url = new URL(String(req.url || ""), "https://localhost");
  const action = String(req.query?.action || url.searchParams.get("action") || "");
  const admin = getAdmin();
  const db = admin?.firestore();

  if (action === "launch") {
    if (!db) return send(res, 200, { claimed: null, seats: FOUNDER_SEATS });
    const snap = await db.doc("meta/launch").get();
    return send(res, 200, { claimed: Number(snap.get("founders") || 0), seats: FOUNDER_SEATS });
  }

  if (req.method !== "POST") return send(res, 405, { error: "Method not allowed" });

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
        await db.doc(`users/${uid}`).set(
          {
            stripeCustomerId: String(session.customer || ""),
            stripeSubscriptionId: String(session.subscription || ""),
            plan: "pro",
            planStatus: "active",
            planUpdatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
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
  const userRef = db.doc(`users/${decoded.uid}`);

  if (action === "claim") {
    const result = await db.runTransaction(async (tx: any) => {
      const launchRef = db.doc("meta/launch");
      const [launch, user] = await Promise.all([tx.get(launchRef), tx.get(userRef)]);
      if (user.get("plan") === "founder") return { plan: "founder", claimed: Number(launch.get("founders") || 0) };
      if (user.get("founderChecked")) return { plan: user.get("plan") || "free", claimed: Number(launch.get("founders") || 0) };
      const claimed = Number(launch.get("founders") || 0);
      if (claimed >= FOUNDER_SEATS) {
        tx.set(userRef, { founderChecked: true }, { merge: true });
        return { plan: user.get("plan") || "free", claimed };
      }
      tx.set(launchRef, { founders: claimed + 1 }, { merge: true });
      tx.set(userRef, { plan: "founder", founderSeat: claimed + 1, founderChecked: true, planUpdatedAt: new Date().toISOString() }, { merge: true });
      return { plan: "founder", seat: claimed + 1, claimed: claimed + 1 };
    });
    return send(res, 200, result);
  }

  const s = stripe();
  if (!s) return send(res, 503, { error: "Payments are not set up yet (STRIPE_SECRET_KEY missing)" });

  if (action === "checkout") {
    const user = await userRef.get();
    if (user.get("plan") === "founder") return send(res, 400, { error: "You already have Pro for life" });
    let customer = String(user.get("stripeCustomerId") || "");
    if (!customer) {
      const c = await s.customers.create({ email: decoded.email || undefined, metadata: { uid: decoded.uid } });
      customer = c.id;
      await userRef.set({ stripeCustomerId: customer }, { merge: true });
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

  if (action === "portal") {
    const user = await userRef.get();
    const customer = String(user.get("stripeCustomerId") || "");
    if (!customer) return send(res, 400, { error: "No subscription yet" });
    const portal = await s.billingPortal.sessions.create({ customer, return_url: `${origin(req)}/billing` });
    return send(res, 200, { url: portal.url });
  }

  return send(res, 400, { error: "Unknown action" });
}
