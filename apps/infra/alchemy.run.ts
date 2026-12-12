import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Alchemy from "alchemy";
import { retain } from "alchemy/RemovalPolicy";
import { Effect } from "effect";

export default Alchemy.Stack(
  "PickpocketBingo",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state({
      workerName: "alchemy-state-store-pickpocket-bingo",
    }),
  },
  Effect.gen(function* pickpocketBingo() {
    const catalog = yield* Cloudflare.D1.Database("Catalog", {
      name: "pickpocket-bingo-catalog",
      migrations: "./migrations",
      importFiles: ["./.alchemy/catalog-v2.sql"],
    }).pipe(retain(true));

    const website = yield* Cloudflare.Website.Vite("Website", {
      name: "pickpocket-bingo",
      rootDir: "../web",
      main: "src/worker.ts",
      memo: {
        include: [
          "src/**",
          "public/**",
          "index.html",
          "vite.config.ts",
          "package.json",
          "../../packages/game/src/**",
          "../../packages/game/data/**",
        ],
        lockfile: true,
      },
      domain: {
        name: "pickpocketbingo.com",
        zoneName: "pickpocketbingo.com",
        aliases: ["www.pickpocketbingo.com"],
      },
      assets: { htmlHandling: "none", runWorkerFirst: true },
      env: { CATALOG: catalog },
    });
    return { url: website.url, database: catalog.databaseName };
  })
);
