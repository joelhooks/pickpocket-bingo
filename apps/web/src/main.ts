import { freshMarks } from "@pickpocket-bingo/game/bingo";
import { deal, newSeed } from "@pickpocket-bingo/game/card";
import { defaultDeck } from "@pickpocket-bingo/game/decks";
import { DeckId } from "@pickpocket-bingo/game/model";
import {
  cardPath,
  marksHash,
  parseCardPath,
  parseMarksHash,
} from "@pickpocket-bingo/game/share";
import { Effect, Layer, Option, Schema } from "effect";
import { BrowserHost } from "effect/ui/html";

import { Bingo } from "./app.js";

import "./styles.css";

const deckFromPath = (pathname: string) =>
  Schema.decodeUnknownOption(DeckId)(
    pathname.split("/").find((part) => part !== "")
  ).pipe(Option.getOrElse(() => defaultDeck));

const startingCard = Effect.fn("bingo.startingCard")(function* startingCard(
  pathname: string,
  hash: string
) {
  const link = parseCardPath(pathname);

  if (Option.isSome(link)) {
    const card = yield* deal(link.value.deck, link.value.seed);

    return { card, marks: parseMarksHash(hash) };
  }

  const seed = yield* newSeed;
  const card = yield* deal(deckFromPath(pathname), seed);

  return { card, marks: freshMarks };
});

const launch = Effect.gen(function* launch() {
  const root = document.querySelector("#app");

  if (root === null) {
    return yield* Effect.die("Pickpocket Bingo needs an #app element");
  }

  const start = yield* startingCard(location.pathname, location.hash);

  yield* Effect.sync(() => {
    history.replaceState(
      null,
      "",
      `${cardPath(start.card)}${marksHash(start.marks)}`
    );
  });

  return yield* Layer.launch(
    BrowserHost.mount(Bingo, { ...start, origin: location.origin }, root)
  );
});

Effect.runFork(launch);
