# [![Pickpocket Bingo](docs/banner.png)](https://pickpocketbingo.com/paris/2ae9v9cg "Play the Paris card")

[Make a travel bingo card](https://pickpocketbingo.com) or [play the Houston edition](https://pickpocketbingo.com/houston/2kv0c1tc).

Pick a city and watch what passes by. An Astros cap, a Space Center bag, a tagged freeway pillar. Mark five in a row across, down or diagonally. The center is free. All 24 squares make a blackout.

This is a parody game of observation. Leave strangers and their belongings alone. Stealing is wrong. Never damage property. The disclaimer and any destination warning appear on screen and in print.

## Play with a group

- Choose one of 60 cities or four trip types. Each deal has a card number.
- **Edit card** changes the location or any of the 24 labels. Clear a field to browse suggestions. Saving a blank field restores the original label. Editing a marked square clears just that mark.
- **Share card** sends one layout with an empty scorecard for each player. Use this button to leave your marks out of the link. Copying the address bar can include progress.
- **New card** deals fresh squares and keeps a custom name for the same destination. Back and Forward revisit previous deals with their marks.
- **Print** fits the game and disclaimer on one portrait sheet of A4 or US Letter.

There are no accounts. Edits and marks live in the URL fragment after the `#`. Anyone with the full link can read them. The server receives only the path and query, so social previews show the underlying numbered deal. Avoid putting personal details in a card.

## Development

Use Node 24.18 or newer and pnpm 11.29.0. The repo pins the package manager for Corepack.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Vite runs the client with the local catalog. The Cloudflare Worker adds server rendering, D1 suggestions, social images and search metadata in production.

```sh
pnpm check
pnpm test
pnpm build
```

The checks cover Effect and TypeScript diagnostics, lint and formatting. Vitest exercises game properties, published deals, editing, sharing, navigation, Worker routes and PNG generation. Lefthook checks the index for private files on commit and push. It also runs the checks and tests before every commit.

## Architecture

The [Rat Stack](https://ratstack.sh) workspace uses Effect, Effect UI and Alchemy.

| Path | Responsibility |
| --- | --- |
| `packages/game` | Catalog, deterministic deals, marks, lines and URL codecs without a DOM |
| `apps/web` | Effect UI, browser commands and subscriptions, Worker rendering, social images and metadata |
| `apps/infra` | Cloudflare Worker, custom domains, D1 migrations and catalog import |

### Stable links and the catalog

A destination such as `/paris` deals a new card. A numbered URL such as `/paris/2j7gxhw9` always refers to a specific layout. The root serves World Tour. Search engines can discover the 64 editions through regular links and the sitemap. Numbered cards have their own Open Graph images and stay out of the search index.

The published catalog lives in `packages/game/data/v2.json`. It has 2,624 distinct labels. Each edition contributes 28 items and 4 street scenes. Shared sets supply 192 travel items, 96 street scenes and 12 themes of 24 items each. Each edition uses three themes, giving it 392 eligible squares.

Version 2 scores each eligible ID with Effect Random and a seed. Each deal takes ten local items, two local street scenes, four theme items, six general items and two general street scenes. A second seeded shuffle positions them around the free space. Original six-character links for the four trip types retain their original ID order.

Keep the published data and ID order frozen. Introduce a new deal version when changing an eligible pool. Route old seeds to their existing snapshot and keep the fixtures in `packages/game/test/golden.test.ts` passing.

### Deploy

The Alchemy stack in `apps/infra/alchemy.run.ts` uses its own state store. Its D1 database holds only the public catalog. The editor fetches suggestions by destination and falls back to the same bundled snapshot if D1 is unavailable.

With scoped Cloudflare credentials supplied by the environment, run the following from the repo root.

```sh
ALCHEMY_PROFILE=pickpocket-bingo pnpm plan
ALCHEMY_PROFILE=pickpocket-bingo pnpm run deploy
```

Both commands regenerate the deterministic catalog import under the ignored `.alchemy` directory. The production deployment builds the Worker and static assets, applies migrations and imports changed data. Check the live homepage, a numbered card, its `/og/<deck>/<seed>.png` image, `/api/catalog/<deck>` and `/sitemap.xml` after shipping.

## License

Project source is MIT licensed. See [LICENSE](LICENSE). Font and icon licenses are in [the asset licenses directory](apps/web/public/licenses/).
