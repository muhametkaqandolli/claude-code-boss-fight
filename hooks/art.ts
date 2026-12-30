import type { Boss } from '../types'

export type Mood = 'angry' | 'hurt' | 'rage' | 'dead'

/** Dead at 0, in rage near the end, hurt right after a hit. */
export const moodOf = (boss: Boss): Mood =>
  boss.hp === 0 ? 'dead' : boss.hp / boss.maxHp <= 0.34 ? 'rage' : boss.change < 0 ? 'hurt' : 'angry'

const SKIN: Record<Mood, [light: string, middle: string, dark: string, glow: string]> = {
  angry: ['#c084fc', '#7c3aed', '#3b0f7a', '#8b5cf6'],
  hurt: ['#f0abfc', '#a21caf', '#4a0d5c', '#d946ef'],
  rage: ['#ff9d6b', '#e11d48', '#6b0a24', '#ff4d2e'],
  dead: ['#a7b0c0', '#64748b', '#334155', '#22c55e'],
}

// ---- The app: a drawing. Its movement is CSS, and stops for people who ask for less motion. ----

const BODY = 'M120 38C172 38 198 74 200 116C202 158 172 184 120 184C68 184 38 158 40 116C42 74 68 38 120 38Z'
const CRACKS = ['M62 92l14 10-8 10 12 12', 'M176 88l-12 14 10 8-14 14', 'M96 46l6 12-10 6 6 8', 'M150 176l-6-12 10-6']
const X = (x: number) => `<path d="M${x - 11} 85l22 22m0-22l-22 22" stroke="#1e293b" stroke-width="7" stroke-linecap="round"/>`

export const bossSvg = (boss: Boss): string => {
  const mood = moodOf(boss)
  const [light, middle, dark, glow] = SKIN[mood]
  const isDead = mood === 'dead'
  const isHit = boss.change < 0
  const cracks = Math.round((1 - boss.hp / boss.maxHp) * CRACKS.length)
  const teeth = Array.from({ length: 6 }, (_, i) => `<path d="M${78 + i * 14} 138l7 ${i % 5 ? 13 : 18} 7-${i % 5 ? 13 : 18}z"/>`).join('')
  const lower = Array.from({ length: 5 }, (_, i) => `<path d="M${85 + i * 14} 164l7-11 7 11z"/>`).join('')
  const sparks = Array.from({ length: 7 }, (_, i) =>
    `<circle class="e" style="animation-delay:-${i * 0.45}s" cx="${36 + i * 28}" cy="${178 - (i % 3) * 14}" r="${2 + (i % 3)}" fill="${isDead ? ['#facc15', '#4ade80', '#60a5fa'][i % 3] : glow}"/>`).join('')
  const eye = `<ellipse cx="120" cy="96" rx="40" ry="32" fill="#fff7e6" stroke="${dark}" stroke-width="5"/>
<g class="look"><circle cx="120" cy="98" r="21" fill="url(#iris)"/><ellipse cx="120" cy="98" rx="6" ry="17" fill="#160510"/><circle cx="128" cy="89" r="5" fill="#fff"/></g>
<path d="M74 60Q100 82 122 80Q144 82 168 60L166 48Q120 66 76 48Z" fill="${dark}"/>`
  const shut = `<path d="M78 82l28 14-28 14M162 82l-28 14 28 14" fill="none" stroke="#fff7e6" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 212">
<defs>
<radialGradient id="skin" cx=".38" cy=".25" r=".85"><stop offset="0" stop-color="${light}"/><stop offset=".5" stop-color="${middle}"/><stop offset="1" stop-color="${dark}"/></radialGradient>
<radialGradient id="aura"><stop offset="0" stop-color="${glow}" stop-opacity=".6"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient>
<radialGradient id="iris"><stop offset="0" stop-color="#fff27a"/><stop offset=".55" stop-color="${mood === 'rage' ? '#ff3d1f' : '#fbbf24'}"/><stop offset="1" stop-color="${mood === 'rage' ? '#8f0d0d' : '#b45309'}"/></radialGradient>
<linearGradient id="horn" x2="0" y2="1"><stop offset="0" stop-color="#fffbeb"/><stop offset="1" stop-color="#c9a46a"/></linearGradient>
</defs>
<style>
.shut{opacity:${isHit ? 1 : 0}}.eye{opacity:${isHit ? 0 : 1}}.hit{opacity:0;transform-box:fill-box;transform-origin:center}
@media (prefers-reduced-motion:no-preference){
.body{transform-origin:120px 190px;animation:${isDead ? 'none' : `breathe ${mood === 'rage' ? 0.7 : 2.4}s ease-in-out infinite`}}
.aura{animation:pulse ${mood === 'rage' ? 0.7 : 2.4}s ease-in-out infinite}
.look{animation:look 5s ease-in-out infinite}
.e{animation:rise 3s linear infinite}
${isHit ? `.all{animation:shake .5s linear}.hit{animation:fly 1.5s ease-out}.flash{animation:flash .45s ease-out}
${isDead ? '' : '.shut{animation:off .1s 1.2s forwards}.eye{animation:on .1s 1.2s forwards}'}` : ''}
}
@keyframes breathe{50%{transform:scale(1.03,.96)}}
@keyframes pulse{50%{opacity:.55}}
@keyframes look{0%,35%,100%{transform:none}45%,60%{transform:translateX(-9px)}70%,88%{transform:translateX(9px)}}
@keyframes rise{0%{transform:none;opacity:0}20%{opacity:1}100%{transform:translateY(-120px);opacity:0}}
@keyframes shake{20%{transform:translate(-12px,3px) rotate(-4deg)}40%{transform:translate(11px,-2px) rotate(4deg)}60%{transform:translate(-7px)}80%{transform:translate(5px)}}
@keyframes flash{0%{opacity:.95}100%{opacity:0}}
@keyframes fly{0%{opacity:0;transform:translateY(16px) scale(.6)}15%{opacity:1;transform:scale(1.2)}70%{opacity:1}100%{opacity:0;transform:translateY(-26px)}}
@keyframes on{to{opacity:1}}@keyframes off{to{opacity:0}}
</style>
<ellipse class="aura" cx="120" cy="112" rx="118" ry="98" fill="url(#aura)"/>
<ellipse cx="120" cy="198" rx="70" ry="9" fill="#000" opacity=".3"/>
${sparks}
<g class="all"><g class="body">
<path d="M66 66C40 58 24 36 30 8C44 28 62 36 90 44Z M174 66C200 58 216 36 210 8C196 28 178 36 150 44Z" fill="url(#horn)" stroke="${dark}" stroke-width="4" stroke-linejoin="round"/>
<path d="M104 42l16-26 16 26z M46 96L24 84l12 28z M194 96l22-12-12 28z" fill="${middle}" stroke="${dark}" stroke-width="4" stroke-linejoin="round"/>
<path d="M76 178l-10 20h34l2-14z M164 178l10 20h-34l-2-14z" fill="${dark}"/>
<path d="${BODY}" fill="url(#skin)" stroke="${dark}" stroke-width="5"/>
<path d="M40 128Q14 132 14 160l10-8 4 14 8-12 10 10q6-18 4-28z M200 128q26 4 26 32l-10-8-4 14-8-12-10 10q-6-18-4-28z" fill="${middle}" stroke="${dark}" stroke-width="4" stroke-linejoin="round"/>
${isDead
      ? `${X(92)}${X(148)}<path d="M88 146q32-20 64 0" fill="none" stroke="#1e293b" stroke-width="6" stroke-linecap="round"/><path d="M124 137h18v16a9 9 0 0 1-18 0z" fill="#fb7185"/>`
      : `<g class="eye">${eye}</g><g class="shut">${shut}</g>
<path d="M72 138h96q-4 32-48 32t-48-32z" fill="#1a0512"/><g fill="#fffbeb">${teeth}${lower}</g>`}
<g fill="none" stroke="${isDead ? '#1e293b' : '#ffd166'}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${CRACKS.slice(0, cracks).map(d => `<path d="${d}"/>`).join('')}</g>
<path class="flash" d="${BODY}" fill="#fff" opacity="0"/>
</g></g>
${isHit ? `<text class="hit" x="200" y="66" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="46" fill="#fde047" stroke="#7c2d12" stroke-width="8" paint-order="stroke">${boss.change}</text>` : ''}
</svg>`
}

// ---- The terminal: the same boss as pixels. Only the left half is written down; the right half mirrors it. ----

const HEAD = ['.H........', '.HH....LLL', '.hHH.LLBBB', '..hHLBBBBB', '...LBBBBBB']
const EYE: Record<'open' | 'shut' | 'dead', string[]> = {
  open: ['..LBKKWWWW', '..BBKWWWII', '..BBKWWWIK', 'C.BBBKWWII'],
  shut: ['..LBWWBBBB', '..BBBBWWBB', '..BBBBWWBB', 'C.BBWWBBBB'],
  dead: ['..LBKBBKBB', '..BBBKKBBB', '..BBBKKBBB', 'C.BBKBBKBB'],
}
const JAW = ['CCBBBBBBBB', '.CBBKTKTKT', '..DBKKTKTK', '..DDBBBBBB', '...DD.....']

export const PIXELS = { columns: 20, rows: 7 }

/** One number per pixel, `0xRRGGBB`, or null where nothing is drawn. */
export const pixels = (boss: Boss): (number | null)[][] => {
  const mood = moodOf(boss)
  const [light, middle, dark] = SKIN[mood].map(hex => parseInt(hex.slice(1), 16))
  const paint: Record<string, number | undefined> = {
    L: light, B: middle, D: dark, C: light, H: 0xfff3d6, h: 0xc9a46a, K: 0x160510, W: 0xfff7e6, T: 0xfffbeb,
    I: mood === 'rage' ? 0xff3d1f : 0xfbbf24,
  }
  const eye = EYE[mood === 'dead' ? 'dead' : boss.change < 0 ? 'shut' : 'open']
  return [...HEAD, ...eye, ...JAW].map(half => [...half, ...[...half].reverse()].map(key => paint[key] ?? null))
}

/** The pixels as a `Raster`'s cells: two pixels, one above the other, share a cell. */
export const bossCells = (boss: Boss): string => {
  const NONE = 0x01000000
  const grid = pixels(boss)
  const words: number[] = []
  for (let y = 0; y < grid.length; y += 2) {
    grid[y]?.forEach((top, x) => {
      const bottom = grid[y + 1]?.[x] ?? null
      if (top !== null) words.push(0x2580, top, bottom ?? NONE)
      else words.push(bottom === null ? 0x20 : 0x2584, bottom ?? NONE, NONE)
    })
  }
  return btoa(String.fromCharCode(...new Uint8Array(Uint32Array.from(words).buffer)))
}
