# Boss fight

A mod for Claude Code. When Claude runs your tests and some of them fail, a boss appears above the prompt. Its health is the number of failing tests. Every test you fix hits it, and when all tests pass it is dead: SHIP IT.

## Install

In a terminal, inside Claude Code:

```
/plugin install boss-fight --marketplace muhametkaqandolli/claude-code-boss-fight
```

Press `y` to add the marketplace, then choose where to install it. Or from your shell:

```
claude plugin install boss-fight --marketplace muhametkaqandolli/claude-code-boss-fight
```

A mod is code that runs on your computer. To see what this one can do before you install it, clone this repository and run `claude plugin validate .` in its folder.

## Good to know

- Reads pytest, Jest and Vitest. It was tried in real sessions with pytest only.
- It sees only the tests that Claude runs, not the ones you run yourself.
- In the Claude app the boss is a drawing that moves; in the terminal it is pixel art.
- It sends nothing anywhere.

## Make it yours

Change its name in `hooks/fight.ts` and how it looks in `hooks/art.ts`. Or ask Claude to do it.

The first version was written by Claude Code from one prompt: "Make me a Claude Code mod called boss-fight. When you run my tests, show a boss above my prompt. Its health bar is the number of failing tests. Every test we fix hits it, and it dies when all tests pass."

## License

MIT
