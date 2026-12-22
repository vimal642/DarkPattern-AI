import test from "node:test";
import assert from "node:assert/strict";
import { analyzeContent, createDefaultClassifier } from "../src/engine.js";
import { extractFeatures } from "../src/classifier.js";
import { extractHtmlSignals, stripHtmlToText } from "../src/signals.js";

test("extractFeatures keeps negation tokens and emits bigrams", () => {
  const feats = extractFeatures("Do not uncheck this box");
  assert.ok(feats.includes("not"));
  assert.ok(feats.includes("uncheck"));
  assert.ok(feats.includes("not_uncheck"));
});

test("Naive Bayes classifier returns normalized probabilities summing to ~1", () => {
  const clf = createDefaultClassifier();
  const probs = clf.predictProba("Flash sale ends in 02:30! Only 1 left in stock.");
  const sum = Object.values(probs).reduce((acc, v) => acc + v, 0);
  assert.ok(Math.abs(sum - 1) < 1e-6, `Expected probabilities sum ~1, got ${sum}`);
  const pred = clf.predict("Flash sale ends in 02:30! Only 1 left in stock.");
  assert.equal(pred.label, "urgency_scarcity");
});

test("analyzeContent handles empty input safely", () => {
  const res = analyzeContent("   ");
  assert.equal(res.riskScore, 0);
  assert.equal(res.grade, "A");
  assert.equal(res.categories.length, 0);
});

test("analyzeContent flags transparent copy as low risk Grade A", () => {
  const res = analyzeContent(
    "Standard plan is $15 per month, including taxes. Cancel anytime in two clicks. Free trial never auto-charges."
  );
  assert.ok(res.riskScore <= 12, `Expected low risk <= 12, got ${res.riskScore}`);
  assert.equal(res.grade, "A");
});

test("analyzeContent detects compound dark patterns with evidence spans and rewrites", () => {
  const copy =
    "Hurry! Only 2 left in stock and 18 people are viewing this item right now. " +
    "Convenience fee and service charge added at final step. " +
    "No thanks, I prefer paying full price and missing out.";
  const res = analyzeContent(copy);
  assert.ok(res.riskScore >= 60, `Expected high risk >= 60, got ${res.riskScore}`);
  assert.ok(["D", "F"].includes(res.grade));
  const ids = res.categories.map((c) => c.id);
  assert.ok(ids.includes("urgency_scarcity"));
  assert.ok(ids.includes("hidden_costs"));
  assert.ok(ids.includes("confirmshaming"));
  assert.ok(res.evidenceSpans.length >= 3);
  assert.equal(res.rewrites.length, res.categories.length);
});

test("HTML mode detects pre-checked checkbox, fine print, and timer class", () => {
  const html = `
    <div class="countdown">Ends in 01:00</div>
    <input type="checkbox" checked />
    <p style="font-size: 8px; opacity: 0.3;">Automatically renews at $49/month with handling fee.</p>
  `;
  const signals = extractHtmlSignals(html);
  const signalIds = signals.map((s) => s.id);
  assert.ok(signalIds.includes("prechecked_box"));
  assert.ok(signalIds.includes("obfuscated_disclosure"));
  assert.ok(signalIds.includes("timer_widget"));
  const text = stripHtmlToText(html);
  assert.ok(text.includes("Automatically renews"));
  assert.ok(!text.includes("<input"));
});
