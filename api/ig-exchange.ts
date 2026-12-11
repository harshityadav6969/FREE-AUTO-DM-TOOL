import { exchangeForLongLivedToken, parseTokenPayload } from "./_lib/igTokens.js";
import { getAdmin } from "./_lib/firebaseAdmin.js";
import { AccountLimit, makeState, readState, saveConnection, UnusableAccount } from "./_lib/igConnect.js";

export const config = { runtime: "nodejs", maxDuration: 25 };

const CANONICAL_REDIRECT = "https://free-auto-dm-tool.vercel.app/";

function resolveRedirectUri(hostHeader: string, requested = "") {
  const host = String(hostHeader || "")
    .split(",")[0]
    .replace(/\/$/, "")
    .toLowerCase();
  // The redirect_uri must equal the one used on the authorize screen. The
  // browser sends it; accept it only when it points at the host we're on.
  if (requested) {
    try {
      const u = new URL(requested);
      if (u.host.toLowerCase() === host) return requested;
    } catch {
      // ignore malformed values
    }
  }
  if (process.env.INSTAGRAM_REDIRECT_URI) return process.env.INSTAGRAM_REDIRECT_URI;
  if (host.includes("free-auto-dm-tool.vercel.app")) return CANONICAL_REDIRECT;
  return CANONICAL_REDIRECT;
}

function redirectFromBody(value: unknown) {
  if (value && typeof value === "object" && "redirectUri" in value) {
    return String((value as { redirectUri?: string }).redirectUri || "");
  }
  if (typeof value === "string") {
    try {
      return String(JSON.parse(value).redirectUri || "");
    } catch {
      return "";
    }
  }
  return "";
}

function stateFromBody(value: unknown) {
  if (value && typeof value === "object" && "state" in value) return String((value as { state?: string }).state || "");
  if (typeof value === "string") {
    try { return String(JSON.parse(value).state || ""); } catch { return ""; }
  }
  return "";
}

function header(req: { headers?: Record<string, unknown> }, name: string) {
  const value = req.headers?.[name] ?? req.headers?.[name.toLowerCase()];
  if (Array.isArray(value)) return String(value[0] || "");
  return String(value || "");
}

function codeFromUnknown(value: unknown) {
  if (!value) return "";
  if (typeof value === "string") {
    try {
      return String(JSON.parse(value).code || "");
    } catch {
      return String(new URLSearchParams(value).get("code") || "");
    }
  }
  if (typeof value === "object" && value && "code" in value) {
    return String((value as { code?: string }).code || "");
  }
  return "";
}

async function readCode(req: any) {
  let fromBody = codeFromUnknown(req.body);
  if (!fromBody && req.query) fromBody = String(req.query.code || "");
  if (!fromBody && typeof req.json === "function") {
    const json = await req.json().catch(() => ({}));
    fromBody = codeFromUnknown(json);
  }
  if (!fromBody && req.readable && req.body == null) {
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    fromBody = codeFromUnknown(Buffer.concat(chunks).toString("utf8"));
  }
  return fromBody.split("#")[0].trim();
}

async function exchangeCode(code: string, redirectUri: string) {
  const appId =
    process.env.INSTAGRAM_APP_ID || process.env.META_APP_ID || "997208969924157";
  const appSecret =
    process.env.INSTAGRAM_APP_SECRET || process.env.META_APP_SECRET || "";
  if (!appSecret) {
    return { ok: false as const, meta: { error: "INSTAGRAM_APP_SECRET is missing on Vercel" } };
  }

  const res = await fetch("https://api.instagram.com/oauth/access_token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: appId,
      client_secret: appSecret,
      grant_type: "authorization_code",
      redirect_uri: redirectUri,
      code,
    }),
    signal: AbortSignal.timeout(8000),
  });
  const raw = await res.text();
  console.log("[ig-exchange] short-lived status", res.status, redirectUri);
  let data: unknown = {};
  try {
    data = JSON.parse(raw);
  } catch {
    data = { raw };
  }
  const parsed = parseTokenPayload(data);
  if (!parsed.token) return { ok: false as const, meta: data };
  // Instagram user ids exceed JavaScript's safe integer range, so JSON.parse
  // rounds them. Read the exact digits from the raw response instead.
  const exactId = raw.match(/"user_id"\s*:\s*"?(\d+)/)?.[1];
  if (exactId) parsed.instagramId = exactId;
  // Log what Instagram granted (never the token) to diagnose permission issues.
  const row = ((data as { data?: Array<Record<string, unknown>> }).data?.[0] || data) as Record<string, unknown>;
  console.log("[ig-exchange] granted", JSON.stringify({ user_id: parsed.instagramId, permissions: row.permissions }));

  const longLived = await exchangeForLongLivedToken(parsed.token);
  if (!longLived.ok) {
    // The short-lived token (1 hour) still works. Connect with it rather
    // than failing; the daily refresh job upgrades it to a 60-day token.
    console.error("[ig-exchange] long-lived exchange failed, using short-lived token", JSON.stringify(longLived.error));
    return {
      ok: true as const,
      parsed: {
        token: parsed.token,
        instagramId: parsed.instagramId,
        expiresIn: 3600,
        tokenType: "short-lived" as const,
        warning: "Connected with a 1-hour token; it will be upgraded automatically.",
        longLivedError: longLived.error,
      },
    };
  }

  return {
    ok: true as const,
    parsed: {
      token: longLived.token,
      instagramId: parsed.instagramId,
      expiresIn: longLived.expiresIn,
      tokenType: "long-lived" as const,
    },
  };
}

export default async function handler(req: any, res: any) {
  const json = (status: number, payload: unknown) => {
    if (res && typeof res.status === "function") {
      res.setHeader("Access-Control-Allow-Origin", "*");
      return res.status(status).json(payload);
    }
    return Response.json(payload, {
      status,
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  };

  try {
    if (req?.method === "OPTIONS") {
      if (res && typeof res.status === "function") {
        res.setHeader("Access-Control-Allow-Origin", "*");
        res.setHeader("Access-Control-Allow-Methods", "POST,GET,OPTIONS");
        res.setHeader("Access-Control-Allow-Headers", "Content-Type");
        return res.status(204).end();
      }
      return new Response(null, { status: 204 });
    }

    // Step 1 (signed in): a signed note naming this Murmur account, sent along with the Instagram login.
    const action = String(req.query?.action || new URL(String(req.url || ""), "https://x").searchParams.get("action") || "");
    if (action === "state") {
      const admin = getAdmin();
      const auth = header(req, "authorization");
      const idToken = auth.startsWith("Bearer ") ? auth.slice(7) : "";
      if (!admin || !idToken) return json(401, { error: "Sign in first" });
      try {
        const decoded = await admin.auth().verifyIdToken(idToken);
        return json(200, { state: makeState(decoded.uid) });
      } catch {
        return json(401, { error: "Sign in first" });
      }
    }

    const host = header(req, "x-forwarded-host") || header(req, "host") || "free-auto-dm-tool.vercel.app";
    const code = await readCode(req);
    const redirectUri = resolveRedirectUri(host, redirectFromBody(req.body));
    if (!code) return json(400, { error: "Code missing", redirectUri });

    const result = await exchangeCode(code, redirectUri);
    if (result.ok) {
      // Step 2: if the login carried a valid note, save the connection on the server right away.
      const uid = readState(stateFromBody(req.body));
      const admin = uid ? getAdmin() : null;
      if (uid && admin) {
        try {
          const saved = await saveConnection(admin.firestore(), uid, result.parsed.token, result.parsed.instagramId, {
            expiresIn: result.parsed.expiresIn,
            tokenType: result.parsed.tokenType,
          });
          return json(200, { ...result.parsed, saved: true, ...saved });
        } catch (error) {
          if (error instanceof UnusableAccount || error instanceof AccountLimit) return json(400, { error: error.message });
          console.log("[ig-exchange] server save failed", error instanceof Error ? error.message : error);
        }
      }
      return json(200, { ...result.parsed, saved: false });
    }
    if ("incomplete" in result && result.incomplete) {
      return json(400, {
        error: "Instagram connection incomplete, please reconnect",
        details: result.meta,
        redirectUri,
      });
    }
    return json(400, {
      error: "Failed to exchange Instagram code",
      details: result.meta,
      redirectUri,
    });
  } catch (error) {
    console.log("[ig-exchange] exception", error instanceof Error ? error.message : error);
    return json(400, {
      error: "Failed to exchange Instagram code",
      details: error instanceof Error ? error.message : String(error),
    });
  }
}
