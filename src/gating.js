// Freemium gating — pure, testable.
// FREE   : unlimited local clips (within a generous local cap), full-text search,
//          export Markdown & JSON (downloaded as files).
// PREMIUM: tags & saved searches, more export formats (CSV / HTML).
// Quick Clip is local-first / zero-server by design, so we do NOT advertise
// cloud sync — it is not implementable in this stack and would be vaporware.
// The premium offer stays honest: features that ship locally.

export const PREMIUM_FEATURES = [
  { id: 'tags', label: 'Tags & saved searches' },
  { id: 'export-pro', label: 'Export to CSV / HTML' },
]

export const FREE_EXPORTS = ['markdown', 'json']
export const PREMIUM_EXPORTS = ['csv', 'html']

export const DEFAULT_SETTINGS = { premium: false }

export function canExport(format, settings) {
  if (FREE_EXPORTS.includes(format)) return true
  return !!settings?.premium && PREMIUM_EXPORTS.includes(format)
}

export function isPremiumFeature(id) {
  return PREMIUM_FEATURES.some((f) => f.id === id)
}
