import { getDeployStore, getStore } from "@netlify/blobs";

const KEY = "household-state-v1";
const headers = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };

function storeForContext() {
  // Keep deploy previews isolated from the real household data.
  if (process.env.CONTEXT === "production") return getStore({ name: "maison-household", consistency: "strong" });
  return getDeployStore({ name: "maison-household-preview", consistency: "strong" });
}

export default async function handler(request) {
  const store = storeForContext();
  if (request.method === "GET") {
    const entry = await store.getWithMetadata(KEY, { type: "json", consistency: "strong" });
    return Response.json({ state: entry?.data ?? null, etag: entry?.etag ?? null }, { headers });
  }
  if (request.method !== "PUT") return new Response("Method not allowed", { status: 405, headers: { ...headers, Allow: "GET, PUT" } });

  let payload;
  try { payload = await request.json(); } catch { return Response.json({ error: "Invalid JSON" }, { status: 400, headers }); }
  if (!payload?.state || typeof payload.state !== "object" || Array.isArray(payload.state) || !Array.isArray(payload.state.products) || !Array.isArray(payload.state.recipes)) {
    return Response.json({ error: "Invalid household state" }, { status: 400, headers });
  }
  if (JSON.stringify(payload.state).length > 2_000_000) return Response.json({ error: "State too large" }, { status: 413, headers });

  const result = payload.etag
    ? await store.setJSON(KEY, payload.state, { onlyIfMatch: payload.etag })
    : await store.setJSON(KEY, payload.state, { onlyIfNew: true });
  if (!result.modified) return Response.json({ error: "State changed elsewhere" }, { status: 409, headers });
  return Response.json({ etag: result.etag ?? null, savedAt: new Date().toISOString() }, { headers });
}

