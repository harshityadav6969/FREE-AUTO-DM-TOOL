import { createHmac, timingSafeEqual } from "node:crypto";
import { ACCOUNT_LIMIT_MESSAGE, limitsFor, type PlanId } from "../../src/lib/plans.js";

// Ties an Instagram login to the Murmur account that started it, so the server can save the
// connection even when Instagram returns to a different browser window (common on Android).

function secret() {
  return process.env.INSTAGRAM_APP_SECRET || process.env.META_APP_SECRET || "";
}

function sign(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

/** state = uid.expiry.signature (valid 20 minutes). */
export function makeState(uid: string) {
  if (!secret()) return "";
  const payload = `${uid}.${Date.now() + 20 * 60 * 1000}`;
  return `${payload}.${sign(payload)}`;
}

export function readState(state: string): string | null {
  if (!state || !secret()) return null;
  const parts = state.split(".");
  if (parts.length !== 3) return null;
  const [uid, exp, sig] = parts;
  const expected = Buffer.from(sign(`${uid}.${exp}`));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  if (!/^[A-Za-z0-9]{10,128}$/.test(uid) || Number(exp) < Date.now()) return null;
  return uid;
}

/** Instagram issued a token but refuses to serve the account (personal account, or not allowed on the app yet). */
export class UnusableAccount extends Error {
  constructor() {
    super("Instagram logged you in but won't let Murmur use this account yet. While Murmur's Meta app is in Development mode, only accounts added as Instagram Testers can be used; once the app is approved and Live, any Professional (Business or Creator) account works.");
  }
}

/** The plan's Instagram account limit was reached for this Murmur account. */
export class AccountLimit extends Error {}

async function graph(path: string, token: string, method: "GET" | "POST" = "GET") {
  const sep = path.includes("?") ? "&" : "?";
  const res = await fetch(`https://graph.instagram.com/v25.0/${path}${sep}access_token=${encodeURIComponent(token)}`, {
    method,
    signal: AbortSignal.timeout(7000),
  });
  return { ok: res.ok, data: (await res.json().catch(() => ({}))) as any };
}

/** Saves the Instagram account to users/{uid} and routes its webhooks there (one owner per IG account). */
export async function saveConnection(
  db: any,
  uid: string,
  token: string,
  knownId: string,
  extras: { expiresIn?: number; tokenType?: string }
) {
  const me = await graph("me?fields=user_id,username,name,profile_picture_url,followers_count,media_count", token);
  if (!me.ok || !me.data.username) {
    console.log("[ig-connect] /me failed", JSON.stringify(me.data));
    throw new UnusableAccount();
  }
  // user_id is the professional account id that webhooks and the media API use.
  const instagramId = String(me.data.user_id || knownId || me.data.id || "").replace(/[^0-9A-Za-z_-]/g, "");
  if (!instagramId) throw new Error("Instagram did not return an account id");
  const tokenExpiresAt = extras.expiresIn ? new Date(Date.now() + extras.expiresIn * 1000).toISOString() : "";
  const now = new Date().toISOString();

  // Plan limit: Free = 1 Instagram account per Murmur (Google) account, Pro = 3. Reconnecting one you already have is fine.
  const billPlan = String((await db.doc(`billing/${uid}`).get()).get("plan") || "free");
  const plan = (["pro", "founder"].includes(billPlan) ? billPlan : "free") as PlanId;
  const existing = (await db.collection(`users/${uid}/accounts`).get()).docs.filter((d: any) => d.id !== instagramId);
  if (existing.length >= limitsFor(plan).accounts) throw new AccountLimit(ACCOUNT_LIMIT_MESSAGE(plan));

  const lookupRef = db.doc(`igLookup/${instagramId}`);
  const previousOwner = String((await lookupRef.get()).get("uid") || "");

  const batch = db.batch();
  batch.set(
    db.doc(`users/${uid}/accounts/${instagramId}`),
    {
      instagramId,
      pageAccessToken: token,
      username: me.data.username || "",
      name: me.data.name || me.data.username || "",
      profilePicture: me.data.profile_picture_url || "",
      followersCount: Number(me.data.followers_count || 0),
      mediaCount: Number(me.data.media_count || 0),
      isActive: true,
      tokenType: extras.tokenType || "long-lived",
      connectedAt: now,
      ...(tokenExpiresAt ? { tokenExpiresAt } : {}),
    },
    { merge: true }
  );
  batch.set(lookupRef, { uid, accountId: instagramId, pageAccessToken: token, updatedAt: now, ...(tokenExpiresAt ? { tokenExpiresAt } : {}) }, { merge: true });
  // An Instagram account belongs to one Murmur account at a time.
  if (previousOwner && previousOwner !== uid) batch.delete(db.doc(`users/${previousOwner}/accounts/${instagramId}`));
  await batch.commit();

  const sub = await graph(`me/subscribed_apps?subscribed_fields=comments,messages,live_comments`, token, "POST");
  if (!sub.ok) console.log("[ig-connect] subscribe failed", JSON.stringify(sub.data));
  return { instagramId, username: String(me.data.username || ""), movedFromOtherAccount: Boolean(previousOwner && previousOwner !== uid), subscribed: sub.ok };
}
