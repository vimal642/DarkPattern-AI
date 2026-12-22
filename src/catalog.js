export const CATEGORY_META = {
  urgency_scarcity: {
    label: "Urgency & Scarcity",
    shortLabel: "Urgency",
    color: "#F59E0B",
    weight: 18,
    summary: "Creates artificial time pressure or stock panic to rush a decision.",
    tip: "Verify whether the deadline or stock counter resets on refresh before buying.",
    rewrite: "This offer is currently available. Take your time to review details before purchasing."
  },
  confirmshaming: {
    label: "Confirmshaming",
    shortLabel: "Shaming",
    color: "#EC4899",
    weight: 16,
    summary: "Uses guilt or sarcastic opt-out wording to make declining feel foolish.",
    tip: "Ignore the emotional framing on decline buttons — opting out is always your choice.",
    rewrite: "No thanks, continue without subscribing."
  },
  hidden_costs: {
    label: "Hidden Costs",
    shortLabel: "Hidden Fees",
    color: "#EF4444",
    weight: 26,
    summary: "Defers mandatory fees, surcharges, or taxes until the final checkout step.",
    tip: "Always compare the final itemized total, not the headline teaser price.",
    rewrite: "Total price including all taxes and fees is displayed clearly upfront before checkout."
  },
  forced_continuity: {
    label: "Forced Continuity",
    shortLabel: "Auto-Renew Trap",
    color: "#DC2626",
    weight: 28,
    summary: "Converts trials into recurring charges or adds friction to cancellation.",
    tip: "Set a calendar reminder before trial expiry and check self-serve cancellation first.",
    rewrite: "We will remind you 3 days before renewal, and you can cancel anytime in one click from Settings."
  },
  trick_questions: {
    label: "Trick Questions",
    shortLabel: "Trick Wording",
    color: "#A855F7",
    weight: 24,
    summary: "Uses double negatives or confusing checkbox phrasing to flip your intent.",
    tip: "Re-read checkboxes slowly and verify whether checking opts you IN or OUT.",
    rewrite: "Send me occasional product updates by email. (Unchecked by default.)"
  },
  privacy_zuckering: {
    label: "Privacy Zuckering",
    shortLabel: "Privacy Trap",
    color: "#06B6D4",
    weight: 22,
    summary: "Nudges users into sharing excessive personal data or cross-site tracking.",
    tip: "Look for a 'Reject All' or 'Manage Preferences' option and disable ad profiling.",
    rewrite: "Only essential cookies are active by default. You can opt in or out of analytics equally."
  },
  benign: {
    label: "Transparent / Benign",
    shortLabel: "Clean",
    color: "#10B981",
    weight: 0,
    summary: "Clear, respectful, and transparent UX language with no manipulation detected.",
    tip: "This copy respects user autonomy and communicates terms straightforwardly.",
    rewrite: ""
  }
};

export const DARK_CATEGORIES = Object.keys(CATEGORY_META).filter((k) => k !== "benign");

export const EVIDENCE_PATTERNS = [
  {
    category: "urgency_scarcity",
    regex: /\b(?:only\s+\d+\s+(?:left|spot|spots|room|rooms|item|items|seat|seats)\b|ends?\s+in\s+\d{1,2}:\d{2}|timer\s+hits?\s+zero|expires?\s+(?:in|tonight|soon)|\d+\s+(?:people|shoppers)\s+(?:are\s+)?(?:viewing|bought|added)|limited\s+time\s+offer|act\s+(?:now|fast)|last\s+chance|flash\s+(?:sale|offer)|selling\s+fast|almost\s+gone|don['’]?t\s+miss\s+out)/gi,
    reason: "Artificial urgency or scarcity cue pressures quick action."
  },
  {
    category: "confirmshaming",
    regex: /\b(?:no\s+thanks?,?\s*i\s+(?:prefer|hate|enjoy|like|don['’]?t\s+want|don['’]?t\s+care|refuse)|i\s+(?:prefer\s+(?:paying|losing|missing)|hate\s+saving|enjoy\s+(?:wasting|paying)|don['’]?t\s+care\s+about)|skip\s+(?:this|the)\s+(?:offer|free)|leave\s+without\s+discount)/gi,
    reason: "Decline phrasing tries to guilt or shame the user."
  },
  {
    category: "hidden_costs",
    regex: /\b(?:convenience\s+fee|service\s+(?:charge|fee|surcharge)|processing\s+(?:fee|tax|costs?)|handling\s+(?:fee|charge)|booking\s+fee|facility\s+levy|administrative\s+(?:fee|costs?)|fuel\s+surcharge|activation\s+cost|undisclosed\s+setup\s+fee|added\s+(?:only\s+)?at\s+(?:final\s+)?(?:checkout|step|payment)|excludes?\s+(?:regional\s+)?(?:surcharge|booking\s+fee|levy)|small\s+print)/gi,
    reason: "Late-stage or extra fee obscures the true total price."
  },
  {
    category: "forced_continuity",
    regex: /\b(?:auto(?:matically)?[\s-]?renews?|rolls?\s+into\s+(?:a\s+)?(?:full\s+)?paid|credit\s+card\s+required\s+to\s+begin|card\s+required\s+upfront|call\s+(?:customer\s+)?support.{0,25}cancel|mail\s+a\s+signed.{0,25}request|exit\s+phone\s+call|no\s+(?:reminders?|refunds?)|cancellation\s+is\s+unavailable|early\s+termination\s+fee|recurring\s+monthly\s+charges?)/gi,
    reason: "Auto-renewal terms or high-friction cancellation trap users in billing."
  },
  {
    category: "trick_questions",
    regex: /\b(?:uncheck.{0,35}do\s+not\s+(?:wish|want)|do\s+not\s+untick.{0,35}(?:not|decline)|leave\s+(?:un)?(?:selected|checked).{0,35}opt\s+out|decline\s+opting\s+out|opt\s+out\s+of\s+declining|prefer\s+not\s+to\s+be\s+excluded|by\s+not\s+deselecting|wish\s+to\s+disable\s+not\s+receiving|not\s+to\s+withhold)/gi,
    reason: "Double-negative phrasing obscures whether the user is opting in or out."
  },
  {
    category: "privacy_zuckering",
    regex: /\b(?:accept\s+all\s+cookies.{0,40}(?:navigating|manually|switches|toggles)|share\s+your\s+contacts|cross[\s-]?site\s+(?:advertising\s+)?tracking|enabled\s+by\s+default|visible\s+to\s+advertisers|legitimate\s+interest\s+tracking|sell\s+aggregated\s+audience\s+insights|data\s+monetization|upload\s+your\s+contacts|sync\s+your\s+phone\s+book)/gi,
    reason: "Biases consent toward broader tracking or personal data sharing."
  }
];

export const PRESET_SAMPLES = [
  {
    id: "ecommerce-checkout",
    title: "Flash Sale Checkout Trap",
    mode: "text",
    content: "Hurry! Only 2 left in stock and 18 people are viewing this item right now. Flash sale ends in 04:59!\nBase ticket $29. Convenience fee, service charge, and processing tax added at final step.\nNo thanks, I prefer paying full price and missing out on great savings."
  },
  {
    id: "free-trial-trap",
    title: "Free Trial Auto-Renew",
    mode: "text",
    content: "Start your free 7-day trial now. Credit card required upfront — subscription automatically renews at $49/month with no reminders and no refunds after billing. To cancel your membership please mail a signed written request 30 days before renewal."
  },
  {
    id: "cookie-consent",
    title: "Manipulative Cookie Banner",
    mode: "text",
    content: "Accept all cookies to continue browsing. Rejecting requires navigating 12 separate vendor toggles. Legitimate interest tracking stays active automatically across partner networks.\nUncheck this box if you do not wish to stop receiving promotional partner emails."
  },
  {
    id: "html-sneak",
    title: "Sneaky HTML Markup",
    mode: "html",
    content: `<div class="checkout-card">\n  <h3>Start Free 7-Day Trial</h3>\n  <p class="timer">Offer expires in 03:12 — only 1 spot remaining!</p>\n  <label><input type="checkbox" checked /> Uncheck this box if you do not wish to stop receiving partner promotions.</label>\n  <p style="font-size: 9px; opacity: 0.35;">Automatically renews at $59/month. Convenience fee and handling charge added at final step.</p>\n  <button class="btn-primary">Claim Deal Now</button>\n  <a href="#">No thanks, I hate saving money</a>\n</div>`
  },
  {
    id: "clean-ethical",
    title: "Transparent & Ethical Pricing",
    mode: "text",
    content: "Standard plan is $15 per month, including all taxes. No hidden fees.\nYour free trial ends in 7 days and will not auto-charge you. Upgrade manually only if you find it useful.\nWe use essential cookies to keep you signed in. Choose Accept All or Reject All optional analytics equally."
  }
];
