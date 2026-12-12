# Agents working in Pickpocket Bingo

Read `VISION.md` first. The game is a straight-faced parody. Use concrete, observable items and existing street damage. Never direct players to steal, vandalize or approach strangers.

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
- `apps/web` is the Effect UI app. Browser side effects and history subscriptions live in `src/commands.ts`. Keep `update` pure. The Worker renders the initial card and serves the public catalog and social images.
- `apps/infra/alchemy.run.ts` is the only deploy definition. It uses its own state store; never the shared one.

## Rules that protect shared links

- A numbered card is `/<deck>/<seed>`. A separate fragment carries optional custom text and marks. Keep these out of the Worker, database and preview images.
- Preserve the original six-character trip decks. Preserve the published version 2 snapshot in `packages/game/data/v2.json`, including order and theme assignments. A pool change needs a new version and a decoder for existing seeds.
- `packages/game/test/golden.test.ts` pins the original deal, a version 2 board and the catalog. If a dependency bump changes the results, stop and investigate before shipping.

## Pins

Versions match [rat-stack](https://ratstack.sh/pins.md): Effect 4.2.0, Alchemy 2.0.0-beta.87, TypeScript 7.0.2, vitest 5.1.2. Keep every package on the same exact pins.
