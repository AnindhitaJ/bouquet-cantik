// Cloudflare Worker: terima foto dari admin (harus login Supabase) & sajikan foto dari R2.
export default {
  async fetch(req, env) {
    const cors = { "Access-Control-Allow-Origin": env.ALLOW_ORIGIN, "Access-Control-Allow-Headers": "Authorization,Content-Type", "Access-Control-Allow-Methods": "GET,PUT,OPTIONS" };
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    if (req.method === "GET" || req.method === "HEAD") {
      const key = new URL(req.url).pathname.slice(1);
      if (!key.startsWith("products/")) return new Response("Not found", { status: 404 });
      const obj = await env.BUCKET.get(key);
      if (!obj) return new Response("Not found", { status: 404 });
      const h = { "Content-Type": obj.httpMetadata?.contentType || "image/webp", "Cache-Control": "public, max-age=31536000, immutable", "ETag": obj.httpEtag, "Access-Control-Allow-Origin": "*" };
      return new Response(req.method === "HEAD" ? null : obj.body, { headers: h });
    }
    if (req.method !== "PUT") return new Response("Method not allowed", { status: 405, headers: cors });
    const u = await fetch(env.SUPABASE_URL + "/auth/v1/user", { headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: req.headers.get("Authorization") || "" } });
    if (!u.ok) return new Response("Unauthorized", { status: 401, headers: cors });
    const adm = await fetch(env.SUPABASE_URL + "/rest/v1/rpc/is_admin", { method: "POST", headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: req.headers.get("Authorization") || "", "Content-Profile": "bouquet", "Content-Type": "application/json" }, body: "{}" });
    if (!adm.ok || (await adm.json()) !== true) return new Response("Forbidden", { status: 403, headers: cors });
    if (req.headers.get("Content-Type") !== "image/webp") return new Response("Hanya WebP maks 2 MB", { status: 400, headers: cors });
    const body = await req.arrayBuffer();
    if (!body.byteLength || body.byteLength > 2e6) return new Response("Hanya WebP maks 2 MB", { status: 400, headers: cors });
    const key = "products/" + crypto.randomUUID() + ".webp";
    await env.BUCKET.put(key, body, { httpMetadata: { contentType: "image/webp", cacheControl: "public, max-age=31536000, immutable" } });
    return Response.json({ url: env.PUBLIC_URL.replace(/\/$/, "") + "/" + key }, { headers: cors });
  },
};
