import assert from "node:assert/strict";
import { it } from "node:test";
import { signupRateLimit } from "./signup-rate-limit";

it("limite les abus d'inscription par IP et sur l'ensemble de l'instance", () => {
  for (let i = 0; i < 5; i++) assert.equal(signupRateLimit("192.0.2.1").allowed, true);
  const blocked = signupRateLimit("192.0.2.1");
  assert.equal(blocked.allowed, false);
  if (!blocked.allowed) assert.ok(blocked.retryAfterSeconds > 0);
  for (let i = 0; i < 55; i++) assert.equal(signupRateLimit(`198.51.100.${i}`).allowed, true);
  assert.equal(signupRateLimit("203.0.113.1").allowed, false);
});
