export function parseTokenPayload(data: unknown) {
  const obj = (data || {}) as {
    access_token?: string;
    user_id?: string | number;
    expires_in?: number;
    data?: Array<{ access_token?: string; user_id?: string | number }>;
  };
  const row = obj.data?.[0];
  return {
    token: String(obj.access_token || row?.access_token || ""),
    instagramId: String(obj.user_id || row?.user_id || ""),
    expiresIn: Number(obj.expires_in || 0),
  };
}

// Meta documents these token endpoints as GET. Try GET first and fall back
// to POST, since either can be rejected depending on the app's API version.
async function callTokenEndpoint(url: string, params: Record<string, string>, timeoutMs: number) {
  const qs = new URLSearchParams(params);
  let last: { status: number; data: unknown } = { status: 0, data: {} };
  for (const method of ["GET", "POST"] as const) {
    try {
      const res =
        method === "GET"
          ? await fetch(`${url}?${qs.toString()}`, { signal: AbortSignal.timeout(timeoutMs) })
          : await fetch(url, {
              method: "POST",
              headers: { "Content-Type": "application/x-www-form-urlencoded" },
              body: qs,
              signal: AbortSignal.timeout(timeoutMs),
            });
      const data = await res.json().catch(() => ({}));
      last = { status: res.status, data };
      if (res.ok && parseTokenPayload(data).token) return { ok: true, ...last };
      console.error(`[ig-token] ${method} ${url} ->`, res.status, JSON.stringify(data));
    } catch (error) {
      last = { status: 0, data: { message: error instanceof Error ? error.message : String(error) } };
      console.error(`[ig-token] ${method} ${url} exception`, JSON.stringify(last.data));
    }
  }
  return { ok: false, ...last };
}

export async function exchangeForLongLivedToken(shortToken: string) {
  const appSecret =
    process.env.INSTAGRAM_APP_SECRET || process.env.META_APP_SECRET || "";
  if (!appSecret) {
    return {
      ok: false as const,
      error: { error: "INSTAGRAM_APP_SECRET is missing on Vercel" },
    };
  }
  if (!shortToken) {
    return { ok: false as const, error: { error: "Short-lived token missing" } };
  }

  const result = await callTokenEndpoint(
    "https://graph.instagram.com/access_token",
    {
      grant_type: "ig_exchange_token",
      client_secret: appSecret,
      access_token: shortToken,
    },
    6000
  );
  const parsed = parseTokenPayload(result.data);
  if (!result.ok || !parsed.token) {
    return { ok: false as const, error: result.data };
  }
  return {
    ok: true as const,
    token: parsed.token,
    expiresIn: parsed.expiresIn || 5184000,
  };
}

export async function refreshLongLivedToken(token: string) {
  const result = await callTokenEndpoint(
    "https://graph.instagram.com/refresh_access_token",
    { grant_type: "ig_refresh_token", access_token: token },
    6000
  );
  const parsed = parseTokenPayload(result.data);
  if (!result.ok || !parsed.token) {
    return { ok: false as const, error: result.data };
  }
  return {
    ok: true as const,
    token: parsed.token,
    expiresIn: parsed.expiresIn || 5184000,
  };
}

export function isExpiredTokenError(details: unknown) {
  const text = JSON.stringify(details || {}).toLowerCase();
  return text.includes('"code":190') || text.includes("session has expired") || text.includes("oauthexception");
}
