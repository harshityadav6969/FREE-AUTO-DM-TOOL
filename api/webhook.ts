import { getAdmin } from "./_lib/firebaseAdmin.js";

export const config = { runtime: "nodejs", maxDuration: 20 };

type Rule = {
  triggerKeyword?: string;
  resource?: string;
  isActive?: boolean;
  mediaId?: string | null;
};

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
      `https://graph.instagram.com/v21.0/me/messages?access_token=${encodeURIComponent(token)}`,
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

function matchesKeyword(text: string, keyword: string) {
  const needle = keyword.trim().toLowerCase().replace(/^@/, "");
  if (!needle) return false;
  return text.toLowerCase().includes(needle);
}

function errorText(data: any) {
  return String(data?.error?.message || data?.message || "Instagram rejected the message").slice(0, 300);
}

async function readBody(req: any) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  if (typeof req.json === "function") return req.json().catch(() => ({}));
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
  } catch {
    return {};
  }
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

export default async function handler(req: any, res: any) {
  const verifyToken = process.env.WEBHOOK_VERIFY_TOKEN || "BOOSTUPP";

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

  const body = await readBody(req);

  try {
    const admin = getAdmin();
    if (!admin) {
      console.log("[webhook] FIREBASE_SERVICE_ACCOUNT missing; cannot look up rules");
      return json(res, 200, "EVENT_RECEIVED");
    }
    const db = admin.firestore();
    const entries = Array.isArray(body?.entry) ? body.entry : [];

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
        continue;
      }
      const base = `users/${account.uid}/accounts/${account.accountId}`;
      const rules = (await db.collection(`${base}/rules`).get()).docs
        .map((d: any) => d.data() as Rule)
        .filter((r: Rule) => r.isActive !== false && r.triggerKeyword && r.resource);
      if (!rules.length) continue;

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
        recipient: Record<string, string>
      ) => {
        const message = String(rule.resource);
        const sent = await sendMessage(account.token, recipient, message);
        console.log("[webhook] dm", sent.ok ? "sent" : "failed", sent.ok ? "" : JSON.stringify(sent.data));
        await ref.set(
          {
            type: sent.ok ? "DM_SENT" : "DM_FAILED",
            ok: sent.ok,
            msg: message,
            keyword: rule.triggerKeyword,
            ...(sent.ok ? {} : { error: errorText(sent.data) }),
            at: new Date().toISOString(),
          },
          { merge: true }
        );
      };

      for (const comment of comments) {
        const text = String(comment.text || comment.message || "");
        const commentId = String(comment.id || comment.comment_id || "");
        const mediaId = String(comment.media?.id || comment.media_id || "");
        const fromId = String(comment.from?.id || "");
        if (!text || !commentId) continue;
        if (fromId && fromId === igUserId) continue; // our own reply

        const rule = rules.find(
          (r: Rule) => matchesKeyword(text, String(r.triggerKeyword)) && (!r.mediaId || r.mediaId === mediaId)
        );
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
        await deliver(ref, rule, { comment_id: commentId });
      }

      for (const event of messages) {
        const text = String(event.message.text);
        const senderId = String(event.sender?.id || "");
        const mid = String(event.message.mid || `${senderId}_${event.timestamp || ""}`);
        if (!senderId) continue;

        // DM keywords only use rules that aren't tied to a specific post.
        const rule = rules.find((r: Rule) => !r.mediaId && matchesKeyword(text, String(r.triggerKeyword)));
        if (!rule) continue;

        const ref = await claim(`m_${mid.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 120)}`, {
          trigger: "DM",
          fromId: senderId,
          fromUsername: "",
          mediaId: "",
          text: text.slice(0, 500),
        });
        if (!ref) continue;
        await deliver(ref, rule, { id: senderId });
      }
    }
  } catch (error) {
    console.log("[webhook] error", error instanceof Error ? error.message : error);
  }

  return json(res, 200, "EVENT_RECEIVED");
}
