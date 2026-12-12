# Agents working in Pickpocket Bingo

Read `VISION.md` first. It's a parody game: squares are dares and jokes, never real instructions.

## This repo is public

Nothing private goes in: no secrets, tokens or `.env` files, no Brain notes, no Muster or agent state, no internal hostnames or machine names. `scripts/public-guard.sh` refuses the common paths on commit and push; it is a backstop, not permission.

## Commands

- `pnpm install`
- `pnpm check`: effect-tsrs typecheck per package, ultracite (oxlint) lint, oxfmt format check.
- `pnpm test`: vitest in every package.
- `pnpm build`: build the web app.
- `pnpm fix`: apply lint and format fixes.

Done means `pnpm check` and `pnpm test` pass. The pre-commit hook runs both. Never skip it: no `-n`, no hook-bypass flags, no `LEFTHOOK=0`. `scripts/vcs-command-policy.js` refuses those in Pi, Claude Code and Cursor.

## Shape

- `packages/game` holds the rules and data in Effect, with no DOM. Randomness goes through Effect's `Random` and `Random.withSeed`, never `Math.random`.
- `apps/web` is the Effect UI app. Side effects (URL, clipboard, share, print, dealing) are Commands in `src/commands.ts`; `update` stays pure.
- `apps/infra/alchemy.run.ts` is the only deploy definition. It uses its own state store; never the shared one.

## Rules that protect shared links

- A card is `/<deck>/<seed>`. Each square is scored by `Random.withSeed(<version>:<deck>:<seed>:<square id>)`.
- Square ids are permanent. Editing text is fine; renaming or reusing an id changes old cards.
- `packages/game/test/golden.test.ts` pins one published card. If it fails after a dependency bump, the bump changed every shared link: stop and raise it.

## Pins

Versions match [rat-stack](https://ratstack.sh/pins.md): Effect 4.2.0, Alchemy 2.0.0-beta.87, TypeScript 7.0.2, vitest 5.1.2. Keep every package on the same exact pins.
