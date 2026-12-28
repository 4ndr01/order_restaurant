import test from "node:test";
import assert from "node:assert/strict";
import { variation, signals, localAdvice } from "./sales-insights";
import { summarize, calendar } from "./premium-analytics";

test("variations positives, négatives, nulles et périodes sans référence", () => {
  assert.equal(variation(120,100),20);
  assert.equal(variation(2,3),-33.3);
  assert.equal(variation(0,20),-100);
  assert.equal(variation(20,0),null);
  assert.equal(variation(10,null),null);
  assert.equal(variation(null,20),null);
});

test("lundi à minuit, dimanche à 23 h et confidentialité des recommandations", () => {
  const dates = calendar(7);
  const row = { cents: 98765, online: 21000, tips: 323, volume: 7 };
  const report = summarize([
    { ...row, kind: "day", label: dates[13] },
    { ...row, kind: "heat", label: "1-00" },
    { ...row, kind: "heat", label: "7-23" },
    { ...row, kind: "hour", label: "23" },
    { ...row, kind: "dish", label: "Nom privé" },
  ], dates);
  assert.deepEqual(report.heat, [{day:0,hour:0,count:7},{day:6,hour:23,count:7}]);
  assert.match(localAdvice(report), /Nom privé/);
  const input = signals(report);
  assert.doesNotMatch(JSON.stringify(input), /Nom privé|98765|21000/);
  assert.equal(input.partEnLignePct,21);
  assert.deepEqual(input.heuresDePointeParis,[23]);
});
