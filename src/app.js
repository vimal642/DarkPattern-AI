import { CATEGORY_META, PRESET_SAMPLES } from "./catalog.js";
import { analyzeContent } from "./engine.js";

const CIRCUMFERENCE = 2 * Math.PI * 74;

const els = {
  input: document.getElementById("auditInput"),
  charCount: document.getElementById("charCount"),
  analyzeBtn: document.getElementById("analyzeBtn"),
  clearBtn: document.getElementById("clearBtn"),
  presetButtons: document.getElementById("presetButtons"),
  modeButtons: Array.from(document.querySelectorAll(".mode-btn")),
  gaugeProgress: document.getElementById("gaugeProgress"),
  riskScoreValue: document.getElementById("riskScoreValue"),
  gradeBadge: document.getElementById("gradeBadge"),
  verdictText: document.getElementById("verdictText"),
  verdictSub: document.getElementById("verdictSub"),
  spanCount: document.getElementById("spanCount"),
  highlightedOutput: document.getElementById("highlightedOutput"),
  htmlSignalsBox: document.getElementById("htmlSignalsBox"),
  htmlSignalsList: document.getElementById("htmlSignalsList"),
  catCount: document.getElementById("catCount"),
  categoriesList: document.getElementById("categoriesList"),
  nbProbList: document.getElementById("nbProbList"),
  rewritesList: document.getElementById("rewritesList"),
  exportJsonBtn: document.getElementById("exportJsonBtn"),
  exportMdBtn: document.getElementById("exportMdBtn")
};

let currentMode = "text";
let lastResult = null;

function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function setMode(mode) {
  currentMode = mode === "html" ? "html" : "text";
  for (const btn of els.modeButtons) {
    const active = btn.dataset.mode === currentMode;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", String(active));
  }
}

function scoreColor(score) {
  if (score <= 12) return "#10B981";
  if (score <= 28) return "#38BDF8";
  if (score <= 48) return "#F59E0B";
  if (score <= 70) return "#F97316";
  return "#EF4444";
}

function renderHighlightedText(text, spans) {
  if (!text) {
    els.highlightedOutput.innerHTML = `<span class="empty-state">Analyzed copy with inline flagged spans will appear here.</span>`;
    return;
  }

  if (!spans.length) {
    els.highlightedOutput.textContent = text;
    return;
  }

  let cursor = 0;
  let html = "";
  for (const span of spans) {
    if (span.start > cursor) {
      html += escapeHtml(text.slice(cursor, span.start));
    }
    const meta = CATEGORY_META[span.category] || { label: span.category, color: "#F59E0B" };
    const title = escapeHtml(`${meta.label}: ${span.reason}`);
    html += `<mark class="hl-mark" title="${title}" style="color:${meta.color};background:${meta.color}22">${escapeHtml(span.text)}</mark>`;
    cursor = span.end;
  }
  if (cursor < text.length) {
    html += escapeHtml(text.slice(cursor));
  }
  els.highlightedOutput.innerHTML = html;
}

function renderResult(result) {
  lastResult = result;

  // Gauge
  const clamped = Math.max(0, Math.min(100, result.riskScore));
  const offset = CIRCUMFERENCE * (1 - clamped / 100);
  els.gaugeProgress.style.strokeDashoffset = String(offset);
  els.gaugeProgress.style.stroke = scoreColor(clamped);
  els.riskScoreValue.textContent = String(clamped);

  // Badge & Verdict
  els.gradeBadge.className = `grade-badge grade-${result.grade}`;
  els.gradeBadge.textContent = `Grade ${result.grade}`;
  els.verdictText.textContent = result.verdict;
  els.verdictSub.textContent = result.categories.length > 0
    ? `Detected ${result.categories.length} manipulation signal(s) across ${result.meta?.sentenceCount || 1} sentence(s).`
    : "No dark patterns flagged in the analyzed copy.";

  // Highlighted inspector
  els.spanCount.textContent = `${result.evidenceSpans.length} flagged span${result.evidenceSpans.length === 1 ? "" : "s"}`;
  renderHighlightedText(result.analyzedText, result.evidenceSpans);

  // HTML structural signals
  if (result.htmlSignals.length > 0) {
    els.htmlSignalsBox.classList.remove("hidden");
    els.htmlSignalsList.innerHTML = result.htmlSignals
      .map(
        (sig) => `
        <div class="signal-item">
          <strong>${escapeHtml(sig.title)}</strong>
          <span>${escapeHtml(sig.detail)}</span>
          <span class="signal-snippet">${escapeHtml(sig.snippet)}</span>
        </div>`
      )
      .join("");
  } else {
    els.htmlSignalsBox.classList.add("hidden");
    els.htmlSignalsList.innerHTML = "";
  }

  // Detected categories
  els.catCount.textContent = `${result.categories.length} active`;
  if (result.categories.length === 0) {
    els.categoriesList.innerHTML = `<p class="empty-state">Clean! No deceptive UX categories crossed the detection threshold.</p>`;
  } else {
    els.categoriesList.innerHTML = result.categories
      .map(
        (cat) => `
        <div class="bar-item">
          <div class="bar-top">
            <span class="bar-label"><span class="dot" style="background:${cat.color}"></span>${escapeHtml(cat.label)}</span>
            <span>${cat.confidence}%</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill" style="width:${cat.confidence}%;background:${cat.color}"></div>
          </div>
          <div class="bar-desc">${escapeHtml(cat.summary)}</div>
        </div>`
      )
      .join("");
  }

  // Naive Bayes probability breakdown
  const probEntries = Object.entries(result.probabilities || {});
  if (probEntries.length === 0) {
    els.nbProbList.innerHTML = `<p class="empty-state">Run an audit to inspect posterior class probabilities.</p>`;
  } else {
    els.nbProbList.innerHTML = probEntries
      .map(([key, pct]) => {
        const meta = CATEGORY_META[key] || { label: key, color: "#38BDF8" };
        return `
        <div class="bar-item">
          <div class="bar-top">
            <span class="bar-label"><span class="dot" style="background:${meta.color}"></span>${escapeHtml(meta.label)}</span>
            <span>${pct.toFixed(1)}%</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill" style="width:${Math.max(pct, 1)}%;background:${meta.color}"></div>
          </div>
        </div>`;
      })
      .join("");
  }

  // Consumer tips & ethical rewrites
  if (result.rewrites.length === 0) {
    els.rewritesList.innerHTML = `<div class="rewrite-card" style="border-left-color:#10B981"><h3>No Fixes Needed</h3><p class="rewrite-tip">This copy communicates clearly without pressuring, shaming, or obscuring key user decisions.</p></div>`;
  } else {
    els.rewritesList.innerHTML = result.rewrites
      .map(
        (rw) => `
        <div class="rewrite-card" style="border-left-color:${rw.color}">
          <h3>${escapeHtml(rw.label)}</h3>
          <p class="rewrite-tip"><strong>User tip:</strong> ${escapeHtml(rw.tip)}</p>
          <div class="rewrite-example"><strong>Ethical rewrite:</strong> “${escapeHtml(rw.suggestion)}”</div>
        </div>`
      )
      .join("");
  }
}

function runAudit() {
  const value = els.input.value;
  els.charCount.textContent = `${value.length} character${value.length === 1 ? "" : "s"}`;
  const result = analyzeContent(value, { mode: currentMode });
  renderResult(result);
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function toMarkdown(result) {
  const lines = [
    "# DarkPattern-AI Audit Report",
    "",
    `- **Risk Score:** ${result.riskScore}/100 (Grade ${result.grade})`,
    `- **Verdict:** ${result.verdict}`,
    `- **Mode:** ${result.mode}`,
    `- **Flagged Evidence Spans:** ${result.evidenceSpans.length}`,
    ""
  ];
  if (result.categories.length) {
    lines.push("## Detected Categories", "");
    for (const c of result.categories) {
      lines.push(`- **${c.label}** (${c.confidence}%): ${c.summary}`);
    }
    lines.push("");
  }
  if (result.rewrites.length) {
    lines.push("## Ethical Rewrite Suggestions", "");
    for (const rw of result.rewrites) {
      lines.push(`- **${rw.label}:** "${rw.suggestion}"`);
    }
  }
  return lines.join("\n");
}

// Mount presets
for (const sample of PRESET_SAMPLES) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "preset-btn";
  btn.textContent = sample.title;
  btn.addEventListener("click", () => {
    setMode(sample.mode);
    els.input.value = sample.content;
    runAudit();
  });
  els.presetButtons.appendChild(btn);
}

for (const btn of els.modeButtons) {
  btn.addEventListener("click", () => {
    setMode(btn.dataset.mode);
    runAudit();
  });
}

els.input.addEventListener("input", () => {
  els.charCount.textContent = `${els.input.value.length} character${els.input.value.length === 1 ? "" : "s"}`;
});
els.analyzeBtn.addEventListener("click", runAudit);
els.clearBtn.addEventListener("click", () => {
  els.input.value = "";
  runAudit();
});

els.exportJsonBtn.addEventListener("click", () => {
  if (!lastResult) return;
  downloadFile("darkpattern-audit.json", JSON.stringify(lastResult, null, 2), "application/json");
});

els.exportMdBtn.addEventListener("click", () => {
  if (!lastResult) return;
  downloadFile("darkpattern-audit.md", toMarkdown(lastResult), "text/markdown");
});

// Load initial showcase preset so page looks immediately impressive
setMode(PRESET_SAMPLES[0].mode);
els.input.value = PRESET_SAMPLES[0].content;
runAudit();
