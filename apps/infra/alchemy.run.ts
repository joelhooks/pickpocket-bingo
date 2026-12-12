import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Alchemy from "alchemy";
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
    const website = yield* Cloudflare.Website.Vite("Website", {
      name: "pickpocket-bingo",
      rootDir: "../web",
      domain: { name: "pickpocketbingo.com", zoneName: "pickpocketbingo.com" },
      assets: { notFoundHandling: "single-page-application" },
    });

    return { url: website.url };
  })
);
