import { deal, newSeed } from "@pickpocket-bingo/game/card";
import { defaultDeck } from "@pickpocket-bingo/game/decks";
import { DeckId, Seed } from "@pickpocket-bingo/game/model";
import { parseCardPath, parseFragment } from "@pickpocket-bingo/game/share";
import { Effect, Layer, Option, Schema } from "effect";
import { BrowserHost, HtmlHydrate } from "effect/ui/html";

import { Bingo } from "./app.js";

import "./styles.css";

const stateFromJson = Schema.decodeUnknownOption(
  Schema.fromJsonString(Schema.Record(Schema.String, Schema.Unknown))
);

const launch = Effect.gen(function* launch() {
  const root = document.querySelector("#app");
  if (!(root instanceof HTMLElement)) {
    return yield* Effect.die("Pickpocket Bingo needs an #app element");
  }
  const { pathname, hash, origin } = location;
  const link = parseCardPath(pathname);
  const edition = Schema.decodeUnknownOption(DeckId)(pathname.split("/")[1]);
  const deck = Option.isSome(link)
    ? link.value.deck
    : Option.getOrElse(edition, () => defaultDeck);
  const serverSeed = Schema.decodeUnknownOption(Seed)(root.dataset.seed);
  const seed = Option.isSome(link)
    ? link.value.seed
    : yield* Option.match(serverSeed, {
        onNone: () => newSeed,
        onSome: Effect.succeed,
      });
  const card = yield* deal(deck, seed);
  const props = { card, origin, ...parseFragment(hash) };
  const state = stateFromJson(document.querySelector("#state")?.textContent);
  if (
    hash === "" &&
    Option.isSome(state) &&
    Option.isSome(serverSeed) &&
    seed === serverSeed.value
  ) {
    return yield* Layer.launch(
      HtmlHydrate.hydrate(Bingo, props, root, state.value)
    );
  }
  root.replaceChildren();
  return yield* Layer.launch(BrowserHost.mount(Bingo, props, root));
});

Effect.runFork(launch);
