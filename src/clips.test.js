import { describe, it, expect } from 'vitest'
import { makeClip, addClip, removeClip, toMarkdown, toJSON, atFreeLimit, relativeTime, filterClips, exportFilename } from './clips.js'
import { canExport, FREE_EXPORTS, PREMIUM_FEATURES } from './gating.js'

const clip = (over) => makeClip({ text: 'hello', url: 'https://a.dev', title: 'A', ts: 1, ...over })

describe('makeClip', () => {
  it('normalises whitespace and falls back title to url', () => {
    const c = makeClip({ text: '  multi   space\n', url: 'https://x.dev', ts: 2 })
    expect(c.text).toBe('multi space')
    expect(c.title).toBe('https://x.dev')
  })
  it('gives a stable id for identical content+ts', () => {
    expect(makeClip({ text: 'x', url: 'u', ts: 5 }).id).toBe(makeClip({ text: 'x', url: 'u', ts: 5 }).id)
  })
})

describe('addClip', () => {
  it('prepends new clips', () => {
    const list = addClip([], clip({ text: 'one' }))
    const list2 = addClip(list, clip({ text: 'two' }))
    expect(list2.map((c) => c.text)).toEqual(['two', 'one'])
  })
  it('dedupes by text+url (moves it to top, no duplicate)', () => {
    let l = addClip([], clip({ text: 'dup' }))
    l = addClip(l, clip({ text: 'other' }))
    l = addClip(l, clip({ text: 'dup' }))
    expect(l.map((c) => c.text)).toEqual(['dup', 'other'])
  })
  it('ignores empty text', () => {
    expect(addClip([], clip({ text: '   ' }))).toEqual([])
  })
  it('caps the list at the limit', () => {
    let l = []
    for (let i = 0; i < 5; i++) l = addClip(l, clip({ text: 'c' + i }), 3)
    expect(l).toHaveLength(3)
    expect(l[0].text).toBe('c4')
  })
})

describe('removeClip', () => {
  it('removes by id', () => {
    const c = clip({ text: 'x' })
    expect(removeClip([c], c.id)).toEqual([])
  })
})

describe('exports', () => {
  const list = [clip({ text: 'first', url: 'https://a.dev', title: 'A' })]
  it('markdown links to the source', () => {
    expect(toMarkdown(list)).toBe('- first — [A](https://a.dev)')
  })
  it('json is valid and strips internal id', () => {
    const parsed = JSON.parse(toJSON(list))
    expect(parsed[0]).toEqual({ text: 'first', url: 'https://a.dev', title: 'A', ts: 1 })
  })
})

describe('atFreeLimit', () => {
  it('flags when the cap is reached', () => {
    expect(atFreeLimit([1, 2], 2)).toBe(true)
    expect(atFreeLimit([1], 2)).toBe(false)
  })
})

describe('relativeTime', () => {
  const NOW = 1_700_000_000_000
  const mn = 60_000
  it('returns empty for missing timestamps', () => {
    expect(relativeTime(0, NOW)).toBe('')
    expect(relativeTime(undefined, NOW)).toBe('')
  })
  it('reads "just now" under a minute', () => {
    expect(relativeTime(NOW - 30_000, NOW)).toBe('just now')
  })
  it('counts minutes, hours and days', () => {
    expect(relativeTime(NOW - 5 * mn, NOW)).toBe('5m ago')
    expect(relativeTime(NOW - 3 * 60 * mn, NOW)).toBe('3h ago')
    expect(relativeTime(NOW - 2 * 24 * 60 * mn, NOW)).toBe('2d ago')
    expect(relativeTime(NOW - 2 * 7 * 24 * 60 * mn, NOW)).toBe('2w ago')
  })
  it('falls back to an ISO date for old clips', () => {
    expect(relativeTime(NOW - 60 * 24 * 60 * mn, NOW)).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
  it('never shows a negative time for a future ts', () => {
    expect(relativeTime(NOW + mn, NOW)).toBe('just now')
  })
})

describe('filterClips', () => {
  const list = [
    makeClip({ text: 'Local-first design', url: 'https://news.ycombinator.com', title: 'Hacker News', ts: 3 }),
    makeClip({ text: 'Manifest V3 workers', url: 'https://developer.chrome.com', title: 'Chrome Docs', ts: 2 }),
    makeClip({ text: 'A nice quote', url: 'https://example.com', title: 'Example', ts: 1 }),
  ]
  it('returns the list unchanged for an empty query', () => {
    expect(filterClips(list, '')).toHaveLength(3)
    expect(filterClips(list, '   ')).toHaveLength(3)
  })
  it('matches clip text case-insensitively', () => {
    expect(filterClips(list, 'manifest').map((c) => c.text)).toEqual(['Manifest V3 workers'])
  })
  it('matches the title and the url too', () => {
    expect(filterClips(list, 'hacker')).toHaveLength(1)
    expect(filterClips(list, 'chrome.com')).toHaveLength(1)
  })
  it('returns nothing when there is no match', () => {
    expect(filterClips(list, 'zzzz')).toEqual([])
  })
})

describe('exportFilename', () => {
  const NOW = Date.UTC(2023, 10, 14) // 2023-11-14
  it('builds a dated, extensioned filename', () => {
    expect(exportFilename('md', NOW)).toBe('quickclip-2023-11-14.md')
    expect(exportFilename('json', NOW)).toBe('quickclip-2023-11-14.json')
  })
  it('sanitises a dirty extension and falls back to txt', () => {
    expect(exportFilename('.MD', NOW)).toBe('quickclip-2023-11-14.md')
    expect(exportFilename('', NOW)).toBe('quickclip-2023-11-14.txt')
    expect(exportFilename('../../evil', NOW)).toBe('quickclip-2023-11-14.evil')
  })
})

describe('gating', () => {
  it('free formats always allowed, premium formats gated', () => {
    FREE_EXPORTS.forEach((f) => expect(canExport(f, { premium: false })).toBe(true))
    expect(canExport('csv', { premium: false })).toBe(false)
    expect(canExport('csv', { premium: true })).toBe(true)
  })
  it('does not advertise cloud sync (local-first, zero-server)', () => {
    const ids = PREMIUM_FEATURES.map((f) => f.id)
    expect(ids).not.toContain('sync')
    const labels = PREMIUM_FEATURES.map((f) => f.label.toLowerCase()).join(' ')
    expect(labels).not.toContain('cloud')
    expect(labels).not.toContain('sync')
  })
})
