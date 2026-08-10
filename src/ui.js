import { SPECIES, loadLog } from './fish.js'

const el = id => document.getElementById(id)
const prompt = el('prompt')
const bars = el('bars')
const toastEl = el('toast')
const bang = el('bang')
const card = el('card')
const logEl = el('log')

let toastTimer = null

export function setPrompt(text) {
  prompt.textContent = text
}

function bar(fill, width = 18) {
  const n = Math.round(Math.max(0, Math.min(1, fill)) * width)
  return '█'.repeat(n) + '░'.repeat(width - n)
}

export function showCastBar(power) {
  bars.textContent = `cast  ${bar(power)}`
}

export function showReelBars(progress, tension) {
  const t = bar(tension)
  bars.innerHTML = tension > 0.75
    ? `line  ${bar(progress)}\ntension  <span class="accent">${t}</span>`
    : `line  ${bar(progress)}\ntension  ${t}`
}

export function clearBars() {
  bars.textContent = ''
}

export function toast(msg) {
  toastEl.textContent = msg
  toastEl.style.opacity = 1
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { toastEl.style.opacity = 0 }, 2200)
}

export function showBang(on) {
  bang.style.opacity = on ? 1 : 0
}

const frame = (lines, width) => {
  const top = '┌' + '─'.repeat(width + 2) + '┐'
  const bottom = '└' + '─'.repeat(width + 2) + '┘'
  const body = lines.map(l => `│ ${l.padEnd(width)} │`)
  return [top, ...body, bottom].join('\n')
}

export function showCard(species, size, isNew) {
  const art = species.art.split('\n').filter(l => l.trim().length)
  const info = [
    '',
    `${species.name}${isNew ? '   NEW' : ''}`,
    `${size} cm · ${species.rarity}`,
    '',
    '[space to release]'
  ]
  const lines = [...art, ...info]
  const width = Math.max(24, ...lines.map(l => l.length))
  card.textContent = frame(lines, width)
  card.style.display = 'block'
}

export function hideCard() {
  card.style.display = 'none'
}

export function toggleLog() {
  if (logEl.style.display === 'block') {
    logEl.style.display = 'none'
    return
  }
  const log = loadLog()
  const lines = ['collection', '']
  for (const s of SPECIES) {
    const entry = log[s.id]
    lines.push(entry
      ? `${s.name.padEnd(20)} x${entry.count}  best ${entry.best}cm`
      : `${'???'.padEnd(20)} ·`)
  }
  lines.push('', '[tab to close]')
  const width = Math.max(...lines.map(l => l.length))
  logEl.textContent = frame(lines, width)
  logEl.style.display = 'block'
}
