/**
 * Extracts structural manipulation signals from raw HTML snippets
 * and converts HTML into clean visible text for NLP analysis.
 */
export function stripHtmlToText(html) {
  return String(html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<\/(p|div|li|h[1-6]|tr|br|label)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

export function extractHtmlSignals(html) {
  const source = String(html || "");
  const signals = [];

  // 1. Pre-checked checkbox detection
  const checkboxRegex = /<input[^>]*type=["']?checkbox["']?[^>]*\bchecked\b[^>]*>/gi;
  const preCheckedMatches = source.match(checkboxRegex) || [];
  if (preCheckedMatches.length > 0) {
    signals.push({
      id: "prechecked_box",
      category: "trick_questions",
      severity: 18,
      title: `Pre-checked checkbox detected (${preCheckedMatches.length})`,
      detail: "Pre-selected checkboxes nudge users into unintended marketing, add-ons, or consent opt-ins.",
      snippet: preCheckedMatches[0].slice(0, 120)
    });
  }

  // 2. Fine-print / low-contrast disclosure near billing or renewal terms
  const finePrintRegex = /<([a-z0-9]+)[^>]*style=["'][^"']*(?:font-size\s*:\s*([0-9.]+)\s*px|opacity\s*:\s*(0?\.[0-5]\d*))[^"']*["'][^>]*>([\s\S]*?)<\/\1>/gi;
  let match;
  while ((match = finePrintRegex.exec(source)) !== null) {
    const fontSize = match[2] ? parseFloat(match[2]) : null;
    const opacity = match[3] ? parseFloat(match[3]) : null;
    const innerText = stripHtmlToText(match[4]);
    const isTiny = fontSize !== null && fontSize <= 10.5;
    const isFaded = opacity !== null && opacity <= 0.55;
    if ((isTiny || isFaded) && innerText.length > 0) {
      const mentionsRisk = /(renew|fee|charge|tax|cancel|billing|trial|terms)/i.test(innerText);
      signals.push({
        id: "obfuscated_disclosure",
        category: mentionsRisk ? "hidden_costs" : "privacy_zuckering",
        severity: mentionsRisk ? 22 : 12,
        title: "Obscured fine-print styling detected",
        detail: mentionsRisk
          ? "Important billing/fee language uses very small font size or low opacity."
          : "Secondary text is styled with low visibility (tiny font or faded opacity).",
        snippet: innerText.slice(0, 140)
      });
    }
  }

  // 3. Countdown timer element or JS class hint
  if (/(class|id)=["'][^"']*(countdown|timer|urgency|flash-sale)[^"']*["']/i.test(source)) {
    signals.push({
      id: "timer_widget",
      category: "urgency_scarcity",
      severity: 12,
      title: "Countdown / urgency UI component found",
      detail: "Markup references a timer or urgency element — verify whether the deadline is genuine.",
      snippet: "Detected timer/countdown/urgency element attribute."
    });
  }

  // 4. Hidden form inputs/divs referencing protection or add-ons
  if (/display\s*:\s*none|visibility\s*:\s*hidden/i.test(source) && /(fee|addon|insurance|subscribe|newsletter)/i.test(source)) {
    signals.push({
      id: "hidden_element",
      category: "hidden_costs",
      severity: 14,
      title: "Hidden markup referencing fees or add-ons",
      detail: "CSS hides content that references add-ons, fees, or subscriptions.",
      snippet: "display:none / visibility:hidden combined with billing keywords."
    });
  }

  return signals;
}
