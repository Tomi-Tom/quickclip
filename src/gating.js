// Freemium gating — pure, testable.
// FREE   : unlimited local clips (within a generous local cap), full-text search,
//          export Markdown & JSON.
// PREMIUM: cloud sync across devices, tags & saved searches, more export formats.
// NB: basic search is now a free feature, so the premium tier advertises tags
// and saved searches instead — keeping the offer honest.

export const PREMIUM_FEATURES = [
  { id: 'sync', label: 'Cloud sync across devices' },
  { id: 'tags', label: 'Tags & saved searches' },
  { id: 'export-pro', label: 'Export to Notion / CSV / HTML' },
]

export const FREE_EXPORTS = ['markdown', 'json']
export const PREMIUM_EXPORTS = ['notion', 'csv', 'html']

export const DEFAULT_SETTINGS = { premium: false }

export function canExport(format, settings) {
  if (FREE_EXPORTS.includes(format)) return true
  return !!settings?.premium && PREMIUM_EXPORTS.includes(format)
}

export function isPremiumFeature(id) {
  return PREMIUM_FEATURES.some((f) => f.id === id)
}
