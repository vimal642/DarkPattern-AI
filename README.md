<div align="center">

# DarkPattern-AI

**Explainable, privacy-first AI auditor that detects UX dark patterns & manipulative consent copy in text and HTML.**

[![CI](https://github.com/vimal642/DarkPattern-AI/actions/workflows/ci.yml/badge.svg)](https://github.com/vimal642/DarkPattern-AI/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-10B981)
![Privacy](https://img.shields.io/badge/Privacy-100%25%20Client--Side-38BDF8)

**[Try Live Demo →](https://vimal642.github.io/DarkPattern-AI/)**

</div>

---

## Why DarkPattern-AI?

Modern websites frequently use subtle psychological nudges — countdown panic, guilt-tripping decline buttons, hidden checkout fees, double-negative checkboxes, and auto-renew traps — to steer user decisions.

**DarkPattern-AI** analyzes UX copy or raw HTML **100% locally in the browser** (zero API keys, zero data sent to any server) and gives you:

- **Risk Score (0–100) & Transparency Grade (`A`–`F`)**
- **Inline Highlighted Evidence Inspector** showing *exact* trigger phrases and why they were flagged
- **Multinomial Naive Bayes Posterior Probabilities** (transparent, inspectable ML math)
- **DOM & Markup Signal Scanner** for HTML snippets (pre-checked checkboxes, faded/tiny fine print, countdown timer hooks, hidden fee elements)
- **Consumer Protection Tips & Ethical Rewrite Suggestions**
- **One-click Report Export** (JSON & Markdown)

---

## Detected Categories

| Category | Example Cue | Risk Weight |
| :--- | :--- | :---: |
| **Urgency & Scarcity** | *"Only 2 left! Offer expires in 04:59"* | Medium |
| **Confirmshaming** | *"No thanks, I prefer paying full price"* | Medium |
| **Hidden Costs** | *"Convenience fee & surcharge added at final step"* | High |
| **Forced Continuity** | *"Auto-renews at $49/mo; mail letter to cancel"* | Critical |
| **Trick Questions** | *"Uncheck if you do not wish to stop emails"* | High |
| **Privacy Zuckering** | *"Accept all cookies or toggle 12 vendor switches"* | High |

---

## Architecture

```mermaid
flowchart LR
    A["Input (Plain Text or Raw HTML)"] --> B{"Mode?"}
    B -- HTML --> C["DOM Signal Extractor (src/signals.js)"]
    C --> D["Clean Visible Text"]
    B -- Text --> D
    D --> E["Unigram + Bigram Tokenizer"]
    E --> F["Multinomial Naive Bayes Classifier (src/classifier.js)"]
    D --> G["Explainable Evidence Span Matcher"]
    C --> H["Hybrid Risk Scorer (src/engine.js)"]
    F --> H
    G --> H
    H --> I["Gauge, Highlights, Probabilities & Ethical Rewrites"]
```

---

## Tech Stack

- **AI / NLP Engine:** Custom zero-dependency **Multinomial Naive Bayes** classifier (unigrams + bigrams, negation-preserving tokenizer, Laplace smoothing $\alpha = 1.0$, numerically stable softmax)
- **Markup Analysis:** Regex/DOM structural signal detector for raw HTML
- **Web Interface:** HTML5, modern CSS3 (responsive glassmorphic dark UI, animated SVG gauge), ES6 Modules
- **Testing & CI:** Built-in `node:test` + held-out benchmark evaluator running on **GitHub Actions**

---

## Project Structure

```text
DarkPattern-AI/
├── index.html                  # Interactive web demo UI
├── assets/styles.css           # Responsive dark-mode UI styling
├── src/
│   ├── classifier.js           # Multinomial Naive Bayes NLP classifier
│   ├── signals.js              # HTML structural signal extractor
│   ├── catalog.js              # Category metadata, evidence rules & presets
│   ├── training-data.js        # Bundled training corpus for browser + Node
│   ├── engine.js               # Hybrid scoring, grading & explainability pipeline
│   ├── evaluate.mjs            # Held-out benchmark evaluation script
│   └── app.js                  # Interactive browser controller & export logic
├── data/
│   ├── training.json           # Labeled training dataset (56 samples, 7 classes)
│   └── benchmark.json          # Separate held-out test set (21 samples, 7 classes)
├── tests/engine.test.mjs       # Automated unit tests (node:test)
└── .github/workflows/ci.yml    # Automated CI testing & evaluation
```

---

## Run Tests & Benchmark Locally

Requires **Node.js 18+** (zero `npm install` needed):

```bash
git clone https://github.com/vimal642/DarkPattern-AI.git
cd DarkPattern-AI
npm test       # Runs unit tests
npm run eval   # Evaluates classifier on held-out benchmark.json
```

To launch the web app locally, serve the folder with any static server (e.g. `npx serve .`) and open it in your browser.

---

## Benchmark Evaluation (Held-Out Set)

Evaluated automatically in **GitHub Actions** ([`src/evaluate.mjs`](src/evaluate.mjs)) against the separate 21-sample `data/benchmark.json` (zero overlap with `data/training.json`):

- **Overall Accuracy:** `95.2%` (20 / 21)
- **Macro F1 Score:** `95.1%`

| Class | Precision | Recall | F1 |
| :--- | :---: | :---: | :---: |
| `confirmshaming` | 100.0% | 100.0% | 100.0% |
| `hidden_costs` | 100.0% | 100.0% | 100.0% |
| `privacy_zuckering` | 100.0% | 100.0% | 100.0% |
| `trick_questions` | 100.0% | 100.0% | 100.0% |
| `urgency_scarcity` | 100.0% | 100.0% | 100.0% |
| `forced_continuity` | 75.0% | 100.0% | 85.7% |
| `benign` | 100.0% | 66.7% | 80.0% |

> **Why the hybrid layer matters:** The standalone Naive Bayes model misclassified one negated reassurance sample (*"never auto-charges"*) as `forced_continuity`. The full `analyzeContent()` pipeline in [`src/engine.js`](src/engine.js) pairs Naive Bayes probabilities with evidence spans and a benign-reassurance guard to reduce false positives on transparent copy.

---

## Limitations & Roadmap

- **Small curated dataset:** Built for transparent demonstration and fast browser execution — future updates can expand the labeled corpus across e-commerce, SaaS, and fintech domains.
- **Planned:** Chrome/Edge browser extension overlay for real-time page auditing, multilingual pattern support, and configurable severity thresholds.

---

## Author

**Vimal Raj M** — [@vimal642](https://github.com/vimal642)
