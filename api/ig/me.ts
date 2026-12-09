export const config = { runtime: "nodejs", maxDuration: 10 };

export default async function handler(request: any, response?: any) {
  const send = (body: unknown, status = 200) => {
    if (response && typeof response.status === "function") return response.status(status).json(body);
    return Response.json(body, { status });
  };

  // On Vercel's Node runtime request.url is a relative path ("/api/ig/me?..."),
  // so it needs a base to parse.
  const token =
    String(request?.query?.accessToken || "") ||
    new URL(String(request?.url || ""), "https://localhost").searchParams.get("accessToken") ||
    "";
  if (!token) return send({ error: "Missing access token" }, 400);

  try {
    const res = await fetch(
      `https://graph.instagram.com/v25.0/me?fields=user_id,username,name,account_type,profile_picture_url,followers_count,media_count&access_token=${encodeURIComponent(token)}`,
      { signal: AbortSignal.timeout(7000) }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.log("[ig/me] graph error", JSON.stringify(data));
      return send({ error: data }, 400);
    }
    return send({
      instagramId: String(data.user_id || data.id || ""),
      username: data.username || "",
      name: data.name || data.username || "",
      profilePicture: data.profile_picture_url || "",
      followersCount: Number(data.followers_count || 0),
      mediaCount: Number(data.media_count || 0),
      accountType: data.account_type || "BUSINESS",
      pageAccessToken: token,
      isActive: true,
    });
  } catch (error) {
    return send({ error: String(error) }, 504);
  }
}
