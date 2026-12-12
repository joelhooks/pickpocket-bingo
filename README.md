# Pickpocket Bingo

Bingo cards of petty-crime dares for your holiday. Pick a destination, deal a card, tap a square when you've done it. Five in a row wins. It's parody: please don't actually do crimes.

Live at [pickpocketbingo.com](https://pickpocketbingo.com) once deployed.

## Run it

You need Node 24.18 or newer and pnpm 11.29 (`corepack enable` picks up the pinned version).

```sh
pnpm install
pnpm dev        # Vite dev server for apps/web
```

Every card lives at `/<deck>/<seed>`, for example `/city/k3x9qp`. The same path always deals the same card. Progress rides in the hash, so a reload keeps your dabs and a shared link starts fresh.

## Check it

```sh
pnpm check      # typecheck (effect-tsrs), lint (ultracite/oxlint), format (oxfmt)
pnpm test       # vitest, including property tests for dealing and bingo lines
pnpm build      # production build of the web app
```

A pre-commit hook runs `check` and `test`; a commit that fails them is refused. Agent harnesses (Pi, Claude Code, Cursor) also refuse attempts to skip the hook. A pre-commit and pre-push guard refuses private paths, because this repo is public.

## Deploy it

Infrastructure is an [Alchemy](https://alchemy.run) stack in `apps/infra/alchemy.run.ts`: one Cloudflare Worker serving the built app as static assets, on `pickpocketbingo.com`, with its own Alchemy state store.

```sh
CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... pnpm plan     # what would change
CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... pnpm deploy   # apply it
```

The first deploy creates the state store Worker (`alchemy-state-store-pickpocket-bingo`). Never point this stack at a shared state store.

## Where things live

| Path | What |
| --- | --- |
| `packages/game` | The game, in Effect: decks of squares, the seeded deal, bingo lines, share links. No DOM. |
| `apps/web` | The screen, in Effect UI (`effect/ui/html`). Tapping, dealing, sharing, printing. |
| `apps/infra` | The Alchemy stack that deploys it. |
| `VISION.md` | What the game is for and what it isn't. |
| `AGENTS.md` | Rules for agents working in this repo. |

## Adding squares

Squares live in `packages/game/src/decks.ts`. Give each one a new, permanent `id`: the deal hashes ids, so editing a square's text is safe, but changing or reusing an id changes every card that held it. Adding squares to a deck changes at most one cell of any existing card.

## Licence

MIT. See `LICENSE`.
