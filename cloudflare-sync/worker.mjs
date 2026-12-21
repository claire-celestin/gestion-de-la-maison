export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Cache-Control": "no-store"
    };
    const json = (body, status = 200) => new Response(JSON.stringify(body), {
      status,
      headers: { ...cors, "Content-Type": "application/json; charset=utf-8" }
    });
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    const url = new URL(request.url);
    if (url.pathname !== "/state") return json({ error: "Not found" }, 404);
    if (request.method === "GET") {
      const row = await env.DB.prepare("SELECT state_json, etag FROM household_state WHERE id = 1").first();
      return json({ state: row ? JSON.parse(row.state_json) : null, etag: row?.etag ?? null });
    }
    if (request.method !== "PUT") return json({ error: "Method not allowed" }, 405);
    let body;
    try {
      if (Number(request.headers.get("content-length") || 0) > 5_000_000) return json({ error: "Payload too large" }, 413);
      body = await request.json();
    } catch { return json({ error: "Invalid JSON" }, 400); }
    if (!body?.state || !Array.isArray(body.state.products) || !Array.isArray(body.state.recipes)) {
      return json({ error: "Invalid household state" }, 400);
    }
    const etag = crypto.randomUUID();
    const state = JSON.stringify(body.state);
    const now = new Date().toISOString();
    const result = typeof body.etag === "string"
      ? await env.DB.prepare("UPDATE household_state SET state_json = ?, etag = ?, updated_at = ? WHERE id = 1 AND etag = ?")
          .bind(state, etag, now, body.etag).run()
      : await env.DB.prepare("INSERT INTO household_state (id, state_json, etag, updated_at) SELECT 1, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM household_state WHERE id = 1)")
          .bind(state, etag, now).run();
    if (result.meta?.changes !== 1) return json({ error: "Conflict" }, 409);
    return json({ etag });
  }
};

