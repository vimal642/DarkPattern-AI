import { readFileSync } from "node:fs";
import { createDefaultClassifier } from "./engine.js";

const benchmark = JSON.parse(
  readFileSync(new URL("../data/benchmark.json", import.meta.url), "utf8")
);
const classifier = createDefaultClassifier();

const labels = [...new Set(benchmark.map((s) => s.label))].sort();
const stats = Object.fromEntries(labels.map((l) => [l, { tp: 0, fp: 0, fn: 0 }]));

let correct = 0;
console.log("=== DarkPattern-AI Held-Out Benchmark Evaluation ===");
console.log(`Samples: ${benchmark.length} across ${labels.length} classes\n`);

for (const sample of benchmark) {
  const pred = classifier.predict(sample.text);
  const ok = pred.label === sample.label;
  if (ok) {
    correct += 1;
    stats[sample.label].tp += 1;
  } else {
    stats[pred.label].fp += 1;
    stats[sample.label].fn += 1;
  }
  const mark = ok ? "PASS" : "MISS";
  console.log(
    `[${mark}] true=${sample.label.padEnd(18)} pred=${pred.label.padEnd(18)} conf=${(pred.confidence * 100).toFixed(1)}%`
  );
}

console.log("\n=== Per-Class Metrics ===");
let macroF1Sum = 0;
for (const label of labels) {
  const { tp, fp, fn } = stats[label];
  const precision = tp + fp === 0 ? 0 : tp / (tp + fp);
  const recall = tp + fn === 0 ? 0 : tp / (tp + fn);
  const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);
  macroF1Sum += f1;
  console.log(
    `${label.padEnd(20)} P=${(precision * 100).toFixed(1).padStart(5)}%  R=${(recall * 100).toFixed(1).padStart(5)}%  F1=${(f1 * 100).toFixed(1).padStart(5)}%`
  );
}

const accuracy = (correct / benchmark.length) * 100;
const macroF1 = (macroF1Sum / labels.length) * 100;
console.log(`\nOverall Accuracy: ${accuracy.toFixed(1)}% (${correct}/${benchmark.length})`);
console.log(`Macro F1 Score:   ${macroF1.toFixed(1)}%`);
