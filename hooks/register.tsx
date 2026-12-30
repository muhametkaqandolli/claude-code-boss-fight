import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Boss, Fight } from '../types'
import { bossCells, bossSvg, PIXELS } from './art'
import { isTestCommand, land, parseRun } from './fight'

const EMPTY: Fight = { total: 0, boss: null }
const fight = atom({ plugin: 'boss-fight', key: 'fight' } as const, EMPTY)

const caption = ({ hp, maxHp, change }: Boss) => {
  if (hp === 0) return 'SHIP IT'
  if (change < 0) return `Hit! ${change} HP`
  if (change > 0) return `It heals! +${change} HP`
  return hp === maxHp ? 'Fix a test to hit it' : 'No damage'
}

export const register: Register = on => {
  // 1. Listen: after every command, was it a test run?
  on('tool.call', async ($, e, next) => {
    const ran = await next(e)
    if (e.tool !== 'Bash' && e.tool !== 'PowerShell') return ran
    const command = String(e.command)
    if (ran.deny !== undefined || !isTestCommand(command)) return ran

    // The fight never gets in the way of the test run's own result.
    try {
      const text = ran.text ?? ''
      // Long output is saved to a file, and the result carries only its start.
      const saved = /Full output saved to: (.+)/.exec(text)?.[1]?.trim()
      const run = parseRun(command, text) ?? (saved ? parseRun(command, await $.fs.read(saved)) : null)
      // 2. Remember: how many tests still fail.
      if (run !== null) await update($, fight, now => land(now, run))
    } catch {
      // Unreadable output: the boss stays as it was.
    }
    return ran
  })

  // A dead boss lies there until the next prompt.
  on('prompt.submit', async ($, e, next) => {
    await update($, fight, now => (now.boss?.hp === 0 ? { ...now, boss: null } : now))
    return next(e)
  })

  // 3. Draw: the boss and its health, above the prompt.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const { boss } = await read($, fight)
    if (boss === null || e.props.hasSurvey) return next(e)

    const isDead = boss.hp === 0
    const color = isDead ? 'success' : 'error'
    const health = `${boss.hp}/${boss.maxHp} HP`
    // One block of health for every test, up to 12; the ones the last hit took are yellow, but a dead boss has none.
    const blocks = Math.min(boss.maxHp, 12)
    const alive = Math.ceil((boss.hp / boss.maxHp) * blocks)
    const lost = boss.hp === 0 ? 0 : Math.min(blocks, Math.ceil(((boss.hp + Math.max(0, -boss.change)) / boss.maxHp) * blocks))
    const paint = (i: number, empty: string) => (i < alive ? '#f43f5e' : i < lost ? '#fbbf24' : empty)

    if (e.surface === 'terminal') {
      const { Box, Raster, Text } = $.ui.resolve(e)
      if (e.props.maxRows < PIXELS.rows || e.props.bodyColumns < 56) {
        return <Text color={color} wrap="truncate-end">{`${isDead ? '(x_x)' : '(ò_ó)'} ${boss.name}  ${health}  ${caption(boss)}`}</Text>
      }
      const width = Math.max(1, Math.floor(36 / blocks) - 1)
      return (
        <Box columnGap={3} alignItems="center">
          <Raster key="boss" columns={PIXELS.columns} rows={PIXELS.rows} cells={bossCells(boss)} />
          <Box flexDirection="column">
            <Text bold color={color}>{`${boss.name}  ${health}`}</Text>
            <Text> </Text>
            <Box columnGap={1}>
              {Array.from({ length: blocks }, (_, i) => <Box width={width} height={1} backgroundColor={paint(i, 'userMessageBackground')} />)}
            </Box>
            <Text> </Text>
            <Text bold={boss.change < 0}>{caption(boss)}</Text>
          </Box>
        </Box>
      )
    }

    const { Box, Text } = $.ui.resolve(e)
    const Svg = 'Svg' in $.ui.resolve(e) ? $.ui.resolve(e as typeof e & { surface: 'desktop' }).Svg : null
    const ink = isDead ? '#22c55e' : '#f43f5e'
    return (
      <Box gap={1.5} alignItems="center" borderStyle="round" borderColor={`${ink}66`} backgroundColor={`${ink}14`} paddingX={1.5} paddingY={0.5}>
        {Svg && <Box flexShrink={0}><Svg source={bossSvg(boss)} alt={`${boss.name}, ${health}`} width={136} height={120} /></Box>}
        <Box flexDirection="column" gap={0.5} flexGrow={1} minWidth={0}>
          <Box justifyContent="space-between" alignItems="center" gap={1}>
            <Text size="heading" weight="semibold" wrap="truncate-end">{boss.name}</Text>
            <Text weight="semibold" color={color}>{health}</Text>
          </Box>
          <Box gap={0.4}>
            {Array.from({ length: blocks }, (_, i) => <Box flexGrow={1} height={0.7} backgroundColor={paint(i, 'promptBorder')} />)}
          </Box>
          <Text weight="semibold" color={isDead ? 'success' : undefined} dimColor={boss.change === 0}>{caption(boss)}</Text>
        </Box>
      </Box>
    )
  })
}
