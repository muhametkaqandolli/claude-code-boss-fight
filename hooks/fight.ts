import type { Boss, Fight } from '../types'

export type Run = { failing: number; total: number; isPartial: boolean }

const RUNNER =
  /\b(pytest|py\.test|jest|vitest|tox|nox)\b|\b(npm|pnpm|yarn|bun|make|just|uv|poetry)\b[^|;&]*\btest/
// A file, a test id, or a flag that selects or stops early.
const NARROWED =
  /::|\.py\b|\.(test|spec)\.|\s(-k|-t|-x|--lf|--last-failed|--sw|--stepwise|--exitfirst|--maxfail|--bail|--onlyChanged|--changed)\b|\b(pytest|jest|vitest)\s[^|;&]*\w\/\w/
const ABORTED = /Interrupted: |stopping after \d+ failure/
const ANSI = /\x1b\[[0-9;]*m/g

export const isTestCommand = (command: string) => RUNNER.test(command)

const count = (line: string, word: string) =>
  Number(new RegExp(`(\\d+) ${word}`).exec(line)?.[1] ?? 0)

/** Reads the last pytest, Jest or Vitest summary in the output, or null. */
export const parseRun = (command: string, output: string): Run | null => {
  const lines = output.replace(ANSI, '').split('\n').map(line => line.trim())
  const summary = lines
    .filter(
      line =>
        /^(=+ )?\d+ (failed|passed|errors?|skipped|xfailed|xpassed|deselected)\b.* in [\d.]+s/.test(line) ||
        /^Tests:?\s+\d+ (failed|passed|skipped|todo)\b/.test(line),
    )
    .at(-1)

  if (summary === undefined) return null

  const failing = count(summary, 'failed') + count(summary, 'errors?\\b')
  const total = failing + count(summary, 'passed')
  if (total === 0) return null

  return {
    failing,
    total,
    isPartial:
      ABORTED.test(output) ||
      count(summary, 'deselected') > 0 ||
      NARROWED.test(command),
  }
}

const NAME = 'FRIDAY DEPLOY'

export const land = (fight: Fight, run: Run): Fight => {
  // Tests that did not run are not fixed: a smaller, narrowed run lands no hit.
  if (run.isPartial && run.total < fight.total) return fight

  const { failing, total } = run
  const alive = fight.boss !== null && fight.boss.hp > 0 ? fight.boss : null

  if (alive === null) {
    if (failing === 0) return { ...fight, total }
    return { ...fight, total, boss: { name: NAME, hp: failing, maxHp: failing, change: 0 } }
  }

  const boss: Boss = {
    ...alive,
    hp: failing,
    maxHp: Math.max(alive.maxHp, failing),
    change: failing - alive.hp,
  }
  return { total, boss }
}
