import assert from "node:assert/strict";
import { test } from "node:test";
import { createLiveRequestGate } from "./live-request";

test("un rafraîchissement lent ne déclenche pas une seconde requête", () => {
  const gate = createLiveRequestGate();
  const first = gate.start()!;
  assert.equal(gate.start(), null);
  first.finish();
  const next = gate.start()!;
  assert.ok(next.isCurrent());
  next.finish();
});
test("une ancienne réponse est invalidée avant un changement de statut", () => {
  const gate = createLiveRequestGate();
  const first = gate.start()!;
  gate.invalidate();
  const next = gate.start()!;
  assert.ok(first.signal.aborted);
  assert.equal(first.isCurrent(), false);
  first.finish();
  assert.ok(next.isCurrent());
  next.finish();
});
test("une requête bloquée est interrompue, puis la reprise reste possible", async () => {
  const gate = createLiveRequestGate(10);
  const first = gate.start()!;
  await new Promise<void>(resolve => first.signal.addEventListener("abort", () => resolve(), { once: true }));
  assert.ok(first.isCurrent());
  first.finish();
  const next = gate.start()!;
  assert.ok(next.isCurrent());
  next.finish();
});
