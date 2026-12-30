import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sandbox } from "./sandbox.mjs";

test("Console mobile · isolation et vérification de bout en bout avec Square simulé", async t => {
  const password = randomUUID();
  const token = randomUUID();
  let order, count = 0;
  const server = sandbox({ POS_TEST_PASSWORD: password, SQUARE_SANDBOX_TOKEN: token }, async (url, init) => {
    count++;
    assert.equal(new URL(url).hostname, "connect.squareupsandbox.com");
    assert.equal(init.headers.Authorization, "Bearer " + token);
    if (url.endsWith("/locations")) return Response.json({
      locations: [{ id: "fr", country: "FR", currency: "EUR", status: "ACTIVE", name: "Test" }]
    });
    if (init.body) order = { ...JSON.parse(init.body).order, id: "abc", state: "OPEN",
      total_money: { amount: 2500, currency: "EUR" } };
    return Response.json({ order });
  });
  await new Promise(resolve => server.listen(0,"127.0.0.1",resolve));
  t.after(() => server.close());
  const base = "http://127.0.0.1:" + server.address().port;
  const headers = { Authorization: "Bearer " + password, "X-Test-Id": randomUUID() };
  assert.equal((await fetch(base + "/healthz")).status, 200);
  assert.ok(!(await (await fetch(base)).text()).includes(token));
  assert.equal((await fetch(base + "/send", {method:"POST"})).status,401);
  assert.equal(count,0);
  const post = () => fetch(base + "/send",{method:"POST",headers});
  const result = await (await post()).json();
  assert.equal(result.history[0].id, "abc");
  assert.equal(count,3);
  assert.ok(!JSON.stringify(result).includes(token));
  assert.equal((await post()).status,429);
});
