import { deal, newSeed } from "@pickpocket-bingo/game/card";
import { DeckId, Seed } from "@pickpocket-bingo/game/model";
import { cardPath, marksHash } from "@pickpocket-bingo/game/share";
import { Effect, Schema } from "effect";
import { Command, Component } from "effect/ui";

import { BingoMessage } from "./model.js";
import type { ShareNoteValue } from "./model.js";

export const DealCard = Command.make(
  "DealCard",
  { args: { deck: DeckId } },
  ({ deck }) =>
    newSeed.pipe(
      Effect.flatMap((seed) => deal(deck, seed)),
      Effect.map((card) => BingoMessage.Dealt({ card }))
    )
);

export const WriteLocation = Command.make(
  "WriteLocation",
  { args: { deck: DeckId, seed: Seed, marks: Schema.Finite } },
  ({ deck, seed, marks }) =>
    Effect.sync(() => {
      const next = `${cardPath({ deck, seed })}${marksHash(marks)}`;

      if (`${location.pathname}${location.hash}` !== next) {
        history.replaceState(null, "", next);
      }

      return Component.noop;
    })
);

const shareCard = (url: string, title: string) =>
  Effect.tryPromise({
    try: () => navigator.share({ title, url }),
    catch: () => "cancelled",
  }).pipe(
    Effect.as<ShareNoteValue>("shared"),
    Effect.orElseSucceed((): ShareNoteValue => "none")
  );

const copyCard = (url: string) =>
  Effect.tryPromise({
    try: () => navigator.clipboard.writeText(url),
    catch: () => "failed",
  }).pipe(
    Effect.as<ShareNoteValue>("copied"),
    Effect.orElseSucceed((): ShareNoteValue => "failed")
  );

export const ShareCard = Command.make(
  "ShareCard",
  { args: { url: Schema.String, title: Schema.String } },
  ({ url, title }) =>
    (typeof navigator.share === "function"
      ? shareCard(url, title)
      : copyCard(url)
    ).pipe(Effect.map((note) => BingoMessage.Shared({ note })))
);

export const PrintCard = Command.make("PrintCard", {}, () =>
  Effect.sync(() => {
    print();

    return Component.noop;
  })
);
