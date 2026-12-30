/** `change` is the last run's effect on hp: negative is damage, positive is healing. */
export type Boss = { name: string; hp: number; maxHp: number; change: number }

/** `total` is the size of the last full run, used to spot partial ones. */
export type Fight = { total: number; boss: Boss | null }

declare module 'claude-code' {
  interface PluginState {
    'boss-fight': { fight: Fight }
  }
}
