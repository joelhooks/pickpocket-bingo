import { deal, newSeed } from "@pickpocket-bingo/game/card";
import { decks } from "@pickpocket-bingo/game/decks";
import { DeckId, Seed } from "@pickpocket-bingo/game/model";
import type { CardValue } from "@pickpocket-bingo/game/model";
import {
  cardFragment,
  cardPath,
  Changes,
  noChanges,
  parseCardPath,
  parseFragment,
} from "@pickpocket-bingo/game/share";
import { Effect, Option, Schema, Stream } from "effect";
import { FetchHttpClient, HttpClient, HttpClientResponse } from "effect/http";
import { Command, Component, Subscription } from "effect/ui";

import { BingoMessage, Suggestions } from "./model.js";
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

export const LoadSuggestions = Command.make(
  "LoadSuggestions",
  { args: { deck: DeckId, origin: Schema.String } },
  ({ deck, origin }) =>
    HttpClient.get(new URL(`/api/catalog/${deck}`, origin)).pipe(
      Effect.flatMap(HttpClientResponse.filterStatusOk),
      Effect.flatMap(HttpClientResponse.schemaBodyJson(Suggestions)),
      Effect.provide(FetchHttpClient.layer),
      Effect.timeout("3 seconds"),
      // The published snapshot is also available offline and on plain Vite.
      Effect.orElseSucceed(() => decks[deck].squares.map(({ text }) => text)),
      Effect.map((choices) => BingoMessage.GotSuggestions({ deck, choices }))
    )
);

// Back and Forward travel between deals. Tapping a square only updates the
// current entry, so going back never makes a player undo a series of taps.
export const cardHistory = (initial: CardValue) =>
  Subscription.make(
    "cardHistory",
    Stream.suspend(() => Stream.fromEventListener(window, "popstate")).pipe(
      Stream.mapEffect(() => {
        const link = parseCardPath(location.pathname);
        const fragment = parseFragment(location.hash);
        const card = Option.isSome(link)
          ? deal(link.value.deck, link.value.seed)
          : Effect.succeed(initial);
        return Effect.map(card, (value) =>
          BingoMessage.Restored({ card: value, ...fragment })
        );
      })
    )
  );

export const WriteLocation = Command.make(
  "WriteLocation",
  {
    args: {
      deck: DeckId,
      seed: Seed,
      marks: Schema.Finite,
      changes: Schema.optionalKey(Changes),
      previous: Schema.optionalKey(Schema.String),
    },
  },
  ({ deck, seed, marks, changes = noChanges, previous }) =>
    Effect.sync(() => {
      const next = `${cardPath({ deck, seed })}${cardFragment(changes, marks)}`;
      const current = `${location.pathname}${location.hash}`;
      if (previous !== undefined) {
        // A landing page is random. Pin its seed before leaving it.
        if (previous !== current) {
          history.replaceState(null, "", previous);
        }
        history.pushState(null, "", next);
      } else if (current !== next) {
        history.replaceState(null, "", next);
      }
      document.title = `${changes.name || decks[deck].name} · Pickpocket Bingo`;
      return Component.noop;
    })
);

const copyCard = (url: string) =>
  Effect.tryPromise({
    try: () => navigator.clipboard.writeText(url),
    catch: () => "failed",
  }).pipe(
    Effect.as<ShareNoteValue>("copied"),
    Effect.orElseSucceed((): ShareNoteValue => "failed")
  );

const shareCard = (url: string, title: string) =>
  Effect.tryPromise({
    try: () => navigator.share({ title, url }),
    catch: (error) =>
      error instanceof DOMException && error.name === "AbortError"
        ? "cancelled"
        : "failed",
  }).pipe(
    Effect.matchEffect({
      onSuccess: () => Effect.succeed<ShareNoteValue>("shared"),
      onFailure: (reason) =>
        reason === "cancelled"
          ? Effect.succeed<ShareNoteValue>("none")
          : copyCard(url),
    })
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
