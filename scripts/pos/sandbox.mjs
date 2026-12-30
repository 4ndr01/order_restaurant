import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { timingSafeEqual, createHash } from "node:crypto";
import { ticket, squareSandbox } from "./register.mjs";

const html = readFileSync(new URL("./sandbox.html", import.meta.url));
const digest = value => createHash("sha256").update(value).digest();

export function sandbox(env, request = fetch) {
  const password = env.POS_TEST_PASSWORD || "";
  const token = env.SQUARE_SANDBOX_TOKEN?.trim();
  const configured = password.length >= 16 && !!token && password !== token;
  const history = [];
  let active = false;
  let next = 0;
  let failures = [];
  return createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Content-Security-Policy", "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
    const reply = (code, data) => {
      res.writeHead(code, { "Content-Type": "application/json" });
      res.end(JSON.stringify(data));
    };
    if (req.method === "GET" && req.url === "/healthz") return reply(200, { ok: true });
    if (req.method === "GET" && req.url === "/") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(html);
    }
    if (req.method !== "POST" || !["/check", "/send"].includes(req.url)) return reply(404, {});
    if (!configured) return reply(503, { error: "Configuration Render à compléter." });
    failures = failures.filter(n => n > Date.now() - 60000);
    if (failures.length >= 12) return reply(429, { error: "Réessayez dans une minute." });
    if (!timingSafeEqual(digest(req.headers.authorization || ""), digest("Bearer " + password))) {
      failures.push(Date.now());
      return reply(401, { error: "Code d’accès incorrect." });
    }
    const send = req.url === "/send";
    if (active || Date.now() < next) return reply(429, { error: "Patientez quelques secondes." });
    active = true;
    next = Date.now() + 1200;
    let attempted = false;
    try {
      const result = await request("https://connect.squareupsandbox.com/v2/locations", {
        headers: { Authorization: "Bearer " + token, "Square-Version": "2025-10-16" },
        redirect: "error", signal: AbortSignal.timeout(10000)
      });
      if (!result.ok) return reply(502, { error: "Accès Square refusé ou indisponible (" + result.status + ")." });
      const { locations = [] } = await result.json();
      const sites = locations.filter(l => l.status === "ACTIVE" && l.country === "FR" &&
        l.currency === "EUR" && l.id && (!env.SQUARE_SANDBOX_LOCATION || l.id === env.SQUARE_SANDBOX_LOCATION));
      if (sites.length !== 1) return reply(409, { error: sites.length ?
        "Précisez SQUARE_SANDBOX_LOCATION dans Render." : "Aucun établissement français actif en euros correspondant." });
      const site = sites[0];
      if (send) {
        const id = req.headers["x-test-id"];
        if (!/^[a-f0-9-]{36}$/.test(id || "")) return reply(400, { error: "Référence invalide." });
        const restaurant = "demo-" + site.id;
        const pos = squareSandbox({ token, location: site.id, restaurant }, request);
        const t = ticket({ restaurantId: restaurant, id, tableId: "4", tableName: "Terrasse 4",
          status: "recue", paymentStatus: "non_requis", paidAmount: 0, tip: 0,
          lines: [{ name: "Galette complète", quantity: 2, unitPrice: 12.5 }], total: 25 });
        attempted = true;
        const order = await pos.verify(await pos.send(t), t);
        if (!history.some(x => x.id === order.id)) {
          history.unshift({ id: order.id, time: Date.now(), name: site.name });
          history.length = Math.min(history.length, 20);
        }
      }
      reply(200, { name: site.name, history });
    } catch {
      reply(502, { error: attempted ? "Envoi ou relecture non confirmé. Réessayez avec la même référence." : "Square Sandbox ne répond pas." });
    } finally { active = false; }
  });
}
