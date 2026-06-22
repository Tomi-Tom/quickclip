import { makeClip, addClip, removeClip, toMarkdown, toJSON, relativeTime, filterClips, exportFilename } from './src/clips.js'
import { PREMIUM_FEATURES, DEFAULT_SETTINGS } from './src/gating.js'

const hasChrome = typeof chrome !== 'undefined' && chrome.scripting && chrome.tabs && chrome.storage
const settings = { ...DEFAULT_SETTINGS }
const $ = (id) => document.getElementById(id)

// Demo seed so the popup is meaningful when opened outside the extension (screenshots).
const DEMO = [
  makeClip({ text: 'Local-first means your data never leaves the device.', url: 'https://news.ycombinator.com/item', title: 'Hacker News', ts: Date.now() - 2 * 60 * 1000 }),
  makeClip({ text: 'Manifest V3 service workers replace background pages.', url: 'https://developer.chrome.com/docs/extensions', title: 'Chrome for Developers', ts: Date.now() - 3 * 60 * 60 * 1000 }),
  makeClip({ text: 'A useful quote worth keeping for later.', url: 'https://example.com/article', title: 'Example article', ts: Date.now() - 2 * 24 * 60 * 60 * 1000 }),
]

let clips = []
let query = ''

async function load() {
  if (hasChrome) {
    const { clips: stored } = await chrome.storage.local.get('clips')
    clips = stored || []
  } else {
    clips = DEMO
  }
  render()
}

async function persist() {
  if (hasChrome) await chrome.storage.local.set({ clips })
  render()
}

function render() {
  const ul = $('clips')
  ul.innerHTML = ''
  const search = $('search')
  if (search) search.style.display = clips.length ? '' : 'none'
  if (!clips.length) {
    $('count').textContent = ''
    ul.innerHTML = '<li class="empty">No clips yet. Select text on a page, then clip it.</li>'
    return
  }
  const shown = filterClips(clips, query)
  $('count').textContent = query
    ? `${shown.length} / ${clips.length} clip(s)`
    : `${clips.length} clip(s)`
  if (!shown.length) {
    ul.innerHTML = '<li class="empty">No clip matches your search.</li>'
    return
  }
  for (const c of shown) {
    const li = document.createElement('li')
    li.className = 'clip'
    li.innerHTML =
      `<div class="clip-text"></div><div class="clip-meta"><span class="clip-src"></span>` +
      `<span class="clip-meta-right"><span class="clip-time"></span>` +
      `<button class="del" title="Delete">✕</button></span></div>`
    li.querySelector('.clip-text').textContent = c.text
    li.querySelector('.clip-src').textContent = c.title || c.url
    const rel = relativeTime(c.ts)
    const timeEl = li.querySelector('.clip-time')
    timeEl.textContent = rel
    if (rel) timeEl.title = new Date(c.ts).toLocaleString()
    li.querySelector('.del').addEventListener('click', async () => {
      clips = removeClip(clips, c.id)
      await persist()
    })
    ul.appendChild(li)
  }
}

async function clipSelection() {
  const status = $('status')
  if (!hasChrome) {
    status.textContent = '(preview — in the extension, this clips the active page’s selection)'
    return
  }
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => ({ text: String(window.getSelection()), url: location.href, title: document.title }),
    })
    if (!result || !result.text.trim()) {
      status.textContent = 'Select some text on the page first.'
      return
    }
    clips = addClip(clips, makeClip({ ...result, ts: Date.now() }))
    await persist()
    status.textContent = '✓ Clipped'
  } catch {
    status.textContent = 'Couldn’t clip this page.'
  }
}

// Truly export: download a file to disk (Blob + anchor). Labels match behaviour.
function downloadOut(text, ext, mime, label) {
  if (!clips.length) {
    $('status').textContent = 'Nothing to export yet.'
    return
  }
  try {
    const blob = new Blob([text], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = exportFilename(ext)
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    $('status').textContent = `✓ ${label} downloaded`
  } catch {
    $('status').textContent = 'Export failed'
  }
}

// Separate, clearly-labelled Copy action (copies the current clips as Markdown).
async function copyOut(text, label) {
  if (!clips.length) {
    $('status').textContent = 'Nothing to copy yet.'
    return
  }
  try {
    await navigator.clipboard.writeText(text)
    $('status').textContent = `✓ ${label} copied to clipboard`
  } catch {
    $('status').textContent = 'Copy failed'
  }
}

$('search').addEventListener('input', (e) => { query = e.target.value; render() })
$('clip').addEventListener('click', clipSelection)
$('exp-md').addEventListener('click', () => downloadOut(toMarkdown(clips), 'md', 'text/markdown', 'Markdown'))
$('exp-json').addEventListener('click', () => downloadOut(toJSON(clips), 'json', 'application/json', 'JSON'))
$('copy-md').addEventListener('click', () => copyOut(toMarkdown(clips), 'Markdown'))
$('upsell').addEventListener('click', () => { $('status').textContent = 'Premium coming soon — thanks!' })

const pl = $('premium-list')
for (const f of PREMIUM_FEATURES) {
  const li = document.createElement('li')
  li.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg><span>${f.label}</span>`
  pl.appendChild(li)
}

load()
