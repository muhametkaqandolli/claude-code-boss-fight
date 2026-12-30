import { describe, expect, test } from 'claude-code/testing'

import type { Boss, Fight } from '../types'
import { bossCells, bossSvg, moodOf, PIXELS, pixels } from './art'
import { isTestCommand, land, parseRun } from './fight'

const boss = (hp: number, change = 0): Boss => ({ name: 'FRIDAY DEPLOY', hp, maxHp: 5, change })
const run = (failing: number, total = 8, isPartial = false) => ({ failing, total, isPartial })
const START: Fight = { total: 0, boss: null }

describe('reading a test run', () => {
  test('pytest, Jest and Vitest', async () => {
    expect(parseRun('pytest -q', '5 failed, 3 passed in 0.04s')).toEqual(run(5))
    expect(parseRun('npx jest', 'Tests:       2 failed, 6 passed, 8 total')).toEqual(run(2))
    expect(parseRun('npx vitest run', '      Tests  \x1b[31m3 failed\x1b[39m | 5 passed (8)')).toEqual(run(3))
  })
  test('anything else is no test run', async () => {
    expect(isTestCommand('cat ci.log')).toBe(false)
    expect(parseRun('pytest --version', 'pytest 9.0.0')).toBe(null)
  })
})

describe('the fight', () => {
  test('starts with the failing tests, loses health, and ends at 0', async () => {
    const first = land(START, run(5))
    expect(first.boss).toEqual(boss(5))
    expect(land(first, run(3)).boss).toEqual(boss(3, -2))
    expect(land(first, run(0)).boss).toEqual(boss(0, -5))
  })
  test('no boss without a failing test, and no hit from a part of the tests', async () => {
    expect(land(START, run(0)).boss).toBe(null)
    const first = land(START, run(5))
    expect(land(first, run(0, 1, true))).toEqual(first)
  })
})

describe('the drawing', () => {
  test('each state has its mood', async () => {
    expect([boss(5), boss(4, -1), boss(1, -1), boss(0, -1)].map(moodOf)).toEqual(['angry', 'hurt', 'rage', 'dead'])
  })
  test('the pixels fill the terminal picture exactly', async () => {
    for (const b of [boss(5), boss(3, -2), boss(1), boss(0, -1)]) {
      expect(pixels(b).length).toBe(PIXELS.rows * 2)
      expect(pixels(b).every(row => row.length === PIXELS.columns)).toBe(true)
      expect(atob(bossCells(b)).length).toBe(PIXELS.columns * PIXELS.rows * 12)
    }
  })
  test('a hit shows its damage in the app drawing', async () => {
    expect(bossSvg(boss(3, -2))).toContain('>-2</text>')
    expect(bossSvg(boss(5)).includes('</text>')).toBe(false)
  })
})

const BAND = {
  plugin: 'boss-fight',
  component: 'AbovePrompt',
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 10, bodyColumns: 75, scroll: { offset: 0, bodyRows: 10 }, view: { isScrolledBack: false } },
} as const

test('failing tests bring the boss up in the terminal and in the app', async ($, on) => {
  let output = '5 failed, 3 passed in 0.04s'
  on('tool.call', () => ({ result: output, text: output }))
  for (const surface of ['terminal', 'desktop'] as const) {
    output = '5 failed, 3 passed in 0.04s'
    await $.tool.call({ tool: 'Bash', command: 'pytest -q' })
    const ui = await $.ui.mount({ ...BAND, surface })
    expect(await ui.find({ type: 'Text', text: /5\/5 HP/ })).toBeDefined()
    expect(await ui.find({ type: surface === 'terminal' ? 'Raster' : 'Svg' })).toBeDefined()
    output = '8 passed in 0.02s'
    await $.tool.call({ tool: 'Bash', command: 'pytest -q' })
    expect(await ui.find({ type: 'Text', text: /SHIP IT/ })).toBeDefined()
    await ui.unmount()
  }
})
