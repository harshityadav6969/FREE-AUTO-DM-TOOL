import { createHmac, timingSafeEqual } from "node:crypto";
import { getAdmin } from "./_lib/firebaseAdmin.js";
import { matchComment, type MatchMode } from "../src/lib/matcher.js";
import { limitsFor, isUnlimited, type PlanId } from "../src/lib/plans.js";

export const config = { runtime: "nodejs", maxDuration: 20, api: { bodyParser: false } };

async function rawBody(req: any): Promise<Buffer> {
  // Meta signs the exact bytes, so never re-serialise a parsed body.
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

/** Meta signs every webhook with the app secret (X-Hub-Signature-256: sha256=<hex>). */
function signedByMeta(raw: Buffer, signature: string) {
  const given = String(signature || "").replace(/^sha256=/, "");
  if (!given) return false;
  const secrets = [process.env.INSTAGRAM_APP_SECRET, process.env.META_APP_SECRET].filter(Boolean) as string[];
  return secrets.some((secret) => {
    const expected = createHmac("sha256", secret).update(raw).digest("hex");
    return expected.length === given.length && timingSafeEqual(Buffer.from(expected), Buffer.from(given));
  });
}

type Rule = {
  id?: string;
  name?: string;
  triggerKeyword?: string;
  resource?: string;
  isActive?: boolean;
  mediaId?: string | null;
  matchMode?: MatchMode;
  keywords?: string[];
  excludeWords?: string[];
  linkUrl?: string;
  linkLabel?: string;
  publicReplies?: string[];
  onlyDms?: boolean;
};

function dmText(rule: Rule) {
  const base = String(rule.resource || "").trim();
  const link = String(rule.linkUrl || "").trim();
  if (!link || base.includes(link)) return base;
  return `${base}\n\n${rule.linkLabel ? `${rule.linkLabel}: ` : ""}${link}`;
}

async function publicReply(token: string, commentId: string, message: string) {
  try {
    const r = await fetch(
      `https://graph.instagram.com/v25.0/${encodeURIComponent(commentId)}/replies?access_token=${encodeURIComponent(token)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
        signal: AbortSignal.timeout(6000),
      }
    );
    if (!r.ok) console.log("[webhook] public reply failed", r.status, (await r.text()).slice(0, 200));
  } catch (error) {
    console.log("[webhook] public reply error", error instanceof Error ? error.message : error);
  }
}

function json(res: any, status: number, body: unknown) {
  if (res && typeof res.status === "function") {
    res.status(status).send(typeof body === "string" ? body : JSON.stringify(body));
    return;
  }
  return new Response(typeof body === "string" ? body : JSON.stringify(body), {
    status,
    headers: { "Content-Type": typeof body === "string" ? "text/plain" : "application/json" },
  });
}

async function sendMessage(token: string, recipient: Record<string, string>, text: string) {
  try {
    const response = await fetch(
      `https://graph.instagram.com/v25.0/me/messages?access_token=${encodeURIComponent(token)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipient, message: { text } }),
        signal: AbortSignal.timeout(8000),
      }
    );
    const data = await response.json().catch(() => ({}));
    return { ok: response.ok, data };
  } catch (error) {
    return { ok: false, data: { message: error instanceof Error ? error.message : String(error) } };
  }
}

function errorText(data: any) {
  return String(data?.error?.message || data?.message || "Instagram rejected the message").slice(0, 300);
}

async function findAccount(db: any, igUserId: string) {
  const lookup = await db.doc(`igLookup/${igUserId}`).get();
  if (lookup.exists) {
    const data = lookup.data() || {};
    if (data.pageAccessToken && data.uid) {
      return {
        token: String(data.pageAccessToken),
        uid: String(data.uid),
        accountId: String(data.accountId || igUserId),
      };
    }
  }
  const grouped = await db.collectionGroup("accounts").where("instagramId", "==", igUserId).limit(1).get();
  if (!grouped.empty) {
    const doc = grouped.docs[0];
    return {
      token: String(doc.get("pageAccessToken") || ""),
      uid: doc.ref.parent.parent?.id || "",
      accountId: doc.id,
    };
  }
  return null;
}

/** Connection check for a signed-in user: what Meta has delivered and what their Instagram account is subscribed to. Never returns tokens. */
async function diagnose(req: any, res: any) {
  const admin = getAdmin();
  const auth = String(req.headers?.authorization || "");
  const idToken = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!admin || !idToken) return json(res, 401, { error: "Sign in first" });
  let uid = "";
  try { uid = (await admin.auth().verifyIdToken(idToken)).uid; } catch { return json(res, 401, { error: "Sign in first" }); }
  const db = admin.firestore();
  const hook = (await db.doc("meta/webhook").get()).data() || {};
  const accountsSnap = await db.collection(`users/${uid}/accounts`).get();
  const accounts = [];
  for (const d of accountsSnap.docs) {
    const a = d.data() || {};
    const igId = String(a.instagramId || d.id);
    const lookup = (await db.doc(`igLookup/${igId}`).get()).data() || {};
    const token = String(a.pageAccessToken || "");
    let subscribed: unknown = null;
    let subscribeError = "";
    let me: any = null;
    if (token) {
      const g = async (path: string, method = "GET") => {
        const r = await fetch(`https://graph.instagram.com/v25.0/${path}${path.includes("?") ? "&" : "?"}access_token=${encodeURIComponent(token)}`, { method, signal: AbortSignal.timeout(7000) });
        return { ok: r.ok, data: (await r.json().catch(() => ({}))) as any };
      };
      me = await g("me?fields=user_id,username").catch(() => null);
      let sub = await g("me/subscribed_apps").catch(() => null);
      const fields = JSON.stringify(sub?.data || {});
      // Repair: subscribe the account if comments or messages are missing.
      if (!sub?.ok || !fields.includes("comments") || !fields.includes("messages")) {
        const fix = await g("me/subscribed_apps?subscribed_fields=comments,messages,live_comments", "POST").catch(() => null);
        if (fix && !fix.ok) subscribeError = String(fix.data?.error?.message || "subscribe failed");
        sub = await g("me/subscribed_apps").catch(() => null);
      }
      subscribed = sub?.ok ? sub.data?.data : sub?.data?.error?.message || "unknown";
    }
    const rules = await db.collection(`users/${uid}/accounts/${d.id}/rules`).get();
    accounts.push({
      docId: d.id,
      username: String(a.username || ""),
      instagramId: igId,
      apiUserId: String(me?.data?.user_id || ""),
      apiUsername: String(me?.data?.username || ""),
      apiError: me && !me.ok ? String(me.data?.error?.message || "") : "",
      lookupPointsHere: lookup.uid === uid && String(lookup.accountId || "") === d.id,
      subscribed,
      subscribeError,
      activeRules: rules.docs.filter((r: any) => r.get("isActive") !== false).map((r: any) => ({ keyword: String(r.get("triggerKeyword") || ""), mode: String(r.get("matchMode") || "contains"), mediaId: String(r.get("mediaId") || "") })),
      lastEventAt: String(a.lastEventAt || ""),
      lastEventNote: String(a.lastEventNote || ""),
    });
  }
  return json(res, 200, {
    webhook: {
      lastPostAt: String(hook.lastPostAt || ""),
      lastKinds: hook.lastKinds || [],
      lastIds: hook.lastIds || [],
      lastUnknownIgId: String(hook.lastUnknownIgId || ""),
      lastUnknownAt: String(hook.lastUnknownAt || ""),
      lastBadSignatureAt: String(hook.lastBadSignatureAt || ""),
    },
    accounts,
  });
}

export default async function handler(req: any, res: any) {
  const verifyToken = process.env.WEBHOOK_VERIFY_TOKEN || "BOOSTUPP";

  if (req.method === "GET" && String(req.query?.action || new URL(req.url, "https://x").searchParams.get("action") || "") === "diag") {
    return diagnose(req, res);
  }

  if (req.method === "GET") {
    const params = new URL(req.url, "https://x").searchParams;
    const mode = req.query?.["hub.mode"] || params.get("hub.mode");
    const token = req.query?.["hub.verify_token"] || params.get("hub.verify_token");
    const challenge = req.query?.["hub.challenge"] || params.get("hub.challenge");
    if (mode === "subscribe" && token === verifyToken) {
      return json(res, 200, String(challenge || ""));
    }
    return json(res, 403, "forbidden");
  }

  const raw = await rawBody(req);
  const sigHeader = String(req.headers?.["x-hub-signature-256"] || (typeof req.headers?.get === "function" ? req.headers.get("x-hub-signature-256") : "") || "");
  if (!signedByMeta(raw, sigHeader)) {
    console.log("[webhook] rejected: bad or missing Meta signature");
    const admin = getAdmin();
    await admin?.firestore().doc("meta/webhook").set({ lastBadSignatureAt: new Date().toISOString() }, { merge: true }).catch(() => {});
    return json(res, 401, "bad signature");
  }
  let body: any = {};
  try { body = JSON.parse(raw.toString("utf8") || "{}"); } catch { body = {}; }

  try {
    const admin = getAdmin();
    if (!admin) {
      console.log("[webhook] FIREBASE_SERVICE_ACCOUNT missing; cannot look up rules");
      return json(res, 200, "EVENT_RECEIVED");
    }
    const db = admin.firestore();
    const entries = Array.isArray(body?.entry) ? body.entry : [];
    // Delivery log: proves whether Meta is sending anything at all (read by the connection check).
    const kinds = entries.flatMap((e: any) => [
      ...(Array.isArray(e.changes) ? e.changes.map((c: any) => String(c.field || "change")) : []),
      ...(Array.isArray(e.messaging) ? e.messaging.map(() => "messaging") : []),
    ]);
    await db.doc("meta/webhook").set(
      { lastPostAt: new Date().toISOString(), lastObject: String(body?.object || ""), lastIds: entries.map((e: any) => String(e.id || "")).slice(0, 5), lastKinds: kinds.slice(0, 10) },
      { merge: true }
    ).catch(() => {});

    for (const entry of entries) {
      const igUserId = String(entry.id || "");
      const comments = (Array.isArray(entry.changes) ? entry.changes : [])
        .filter((c: { field?: string }) => c.field === "comments" || c.field === "live_comments")
        .map((c: { value?: Record<string, any> }) => c.value || {});
      const messages = (Array.isArray(entry.messaging) ? entry.messaging : []).filter(
        (m: any) => m?.message?.text && !m.message.is_echo && String(m.sender?.id || "") !== igUserId
      );
      if (!igUserId || (!comments.length && !messages.length)) continue;

      const account = await findAccount(db, igUserId);
      if (!account?.token || !account.uid) {
        console.log("[webhook] no connected account for ig user", igUserId);
        await db.doc("meta/webhook").set({ lastUnknownIgId: igUserId, lastUnknownAt: new Date().toISOString() }, { merge: true }).catch(() => {});
        continue;
      }
      const base = `users/${account.uid}/accounts/${account.accountId}`;
      const rules = (await db.collection(`${base}/rules`).get()).docs
        .map((d: any) => ({ id: d.id, ...(d.data() as Rule) }))
        .filter((r: Rule) => r.isActive !== false && r.resource);
      // Heartbeat: shows in the app whether Instagram is delivering events, and what happened.
      const firstText = String(comments[0]?.text || messages[0]?.message?.text || "").slice(0, 80);
      const note = !rules.length
        ? "No active automations on this account"
        : comments.length
          ? (rules.some((r: Rule) => !r.onlyDms && (!r.mediaId || r.mediaId === String(comments[0]?.media?.id || "")) && matchComment(r, String(comments[0]?.text || "")))
            ? "Comment matched an automation"
            : "Comment did not match any automation")
          : "DM received";
      await db.doc(base).set(
        { lastEventAt: new Date().toISOString(), lastEventKind: comments.length ? "comment" : "dm", lastEventText: firstText, lastEventNote: note },
        { merge: true }
      ).catch(() => {});
      if (!rules.length) continue;

      // Plan comes from billing/{uid}, which only the server can write.
      const billSnap = await db.doc(`billing/${account.uid}`).get();
      const plan = (["pro", "founder"].includes(billSnap.get("plan")) ? billSnap.get("plan") : "free") as PlanId;
      // Account limit: only the oldest N connected Instagram accounts run (Free 1, Pro 3).
      const owned = (await db.collection(`users/${account.uid}/accounts`).get()).docs
        .map((d: any) => ({ id: d.id, at: String(d.get("connectedAt") || "") }))
        .sort((a: any, b: any) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id))
        .slice(0, limitsFor(plan).accounts)
        .map((a: any) => a.id);
      if (!owned.includes(account.accountId)) {
        await db.doc(base).set({ lastEventNote: "Paused: over your plan's Instagram account limit" }, { merge: true }).catch(() => {});
        continue;
      }
      // Free plan: only the 3 oldest active automations run.
      if (!isUnlimited(plan)) {
        const ts = (r: any) => (r.createdAt?.toMillis ? r.createdAt.toMillis() : Date.parse(r.createdAt || "") || 0);
        rules.sort((a: any, b: any) => ts(a) - ts(b));
        rules.splice(limitsFor(plan).automations);
      }
      // Post-specific rules win over global ones.
      rules.sort((a: Rule, b: Rule) => Number(Boolean(b.mediaId)) - Number(Boolean(a.mediaId)));
      const month = new Date().toISOString().slice(0, 7);
      const usageRef = db.doc(`users/${account.uid}/usage/${month}`);
      const underLimit = async () => {
        if (isUnlimited(plan)) return true;
        const used = Number((await usageRef.get()).get("dms") || 0);
        return used < limitsFor(plan).dmsPerMonth;
      };
      const FieldValue = admin.firestore.FieldValue;

      const logs = db.collection(`${base}/logs`);

      // Claims the event so Meta's retries never send a second DM.
      const claim = async (id: string, data: Record<string, unknown>) => {
        const ref = logs.doc(id);
        try {
          await ref.create({ ...data, type: "PENDING", ok: false, at: new Date().toISOString() });
          return ref;
        } catch {
          return null;
        }
      };

      const deliver = async (
        ref: any,
        rule: Rule,
        recipient: Record<string, string>,
        matched: string
      ) => {
        if (!(await underLimit())) {
          await ref.set(
            { type: "LIMIT", ok: false, keyword: rule.triggerKeyword || "", error: "Monthly Free plan DM limit reached", at: new Date().toISOString() },
            { merge: true }
          );
          return false;
        }
        const message = dmText(rule);
        const sent = await sendMessage(account.token, recipient, message);
        if (sent.ok) {
          await usageRef.set({ dms: FieldValue.increment(1), updatedAt: new Date().toISOString() }, { merge: true });
          await db.doc(`${base}/rules/${rule.id}`).set({ sentCount: FieldValue.increment(1), lastSentAt: new Date().toISOString() }, { merge: true }).catch(() => {});
        }
        console.log("[webhook] dm", sent.ok ? "sent" : "failed", sent.ok ? "" : JSON.stringify(sent.data));
        await ref.set(
          {
            type: sent.ok ? "DM_SENT" : "DM_FAILED",
            ok: sent.ok,
            msg: message,
            keyword: matched || rule.triggerKeyword || "",
            ruleId: rule.id || "",
            ruleName: rule.name || "",
            ...(sent.ok ? {} : { error: errorText(sent.data) }),
            at: new Date().toISOString(),
          },
          { merge: true }
        );
        return sent.ok;
      };

      for (const comment of comments) {
        const text = String(comment.text || comment.message || "");
        const commentId = String(comment.id || comment.comment_id || "");
        const mediaId = String(comment.media?.id || comment.media_id || "");
        const fromId = String(comment.from?.id || "");
        if (!text || !commentId) continue;
        if (fromId && fromId === igUserId) continue; // our own reply

        let matched = "";
        const rule = rules.find((r: Rule) => {
          if (r.onlyDms) return false;
          if (r.mediaId && r.mediaId !== mediaId) return false;
          const m = matchComment(r, text);
          if (m) matched = m;
          return Boolean(m);
        });
        if (!rule) continue;

        const ref = await claim(`c_${commentId}`, {
          trigger: "COMMENT",
          commentId,
          mediaId,
          fromId,
          fromUsername: String(comment.from?.username || ""),
          text: text.slice(0, 500),
        });
        if (!ref) continue;
        const ok = await deliver(ref, rule, { comment_id: commentId }, matched);
        const replies = (rule.publicReplies || []).map((r: string) => String(r).trim()).filter(Boolean);
        if (ok && replies.length) {
          await publicReply(account.token, commentId, replies[Math.floor(Math.random() * replies.length)]);
        }
      }

      for (const event of messages) {
        const text = String(event.message.text);
        const senderId = String(event.sender?.id || "");
        const mid = String(event.message.mid || `${senderId}_${event.timestamp || ""}`);
        if (!senderId) continue;

        // DM keywords only use keyword rules that aren't tied to a specific post.
        let matched = "";
        const rule = rules.find((r: Rule) => {
          if (r.mediaId || (r.matchMode || "contains") === "any") return false;
          const m = matchComment(r, text);
          if (m) matched = m;
          return Boolean(m);
        });
        if (!rule) continue;

        const ref = await claim(`m_${mid.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 120)}`, {
          trigger: "DM",
          fromId: senderId,
          fromUsername: "",
          mediaId: "",
          text: text.slice(0, 500),
        });
        if (!ref) continue;
        await deliver(ref, rule, { id: senderId }, matched);
      }
    }
  } catch (error) {
    console.log("[webhook] error", error instanceof Error ? error.message : error);
  }

  return json(res, 200, "EVENT_RECEIVED");
}
