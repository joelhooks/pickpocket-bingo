import { expect, it } from "@effect/vitest";
import { freshMarks, fullCard, isMarked } from "@pickpocket-bingo/game/bingo";
import { deal } from "@pickpocket-bingo/game/card";
import { centreIndex, Seed } from "@pickpocket-bingo/game/model";
import { cardFragment, noChanges } from "@pickpocket-bingo/game/share";
import { Effect } from "effect";
import { Component } from "effect/ui";
import { Story } from "effect/ui/testing";

import { Bingo } from "../src/app.js";
import {
  DealCard,
  LoadSuggestions,
  ShareCard,
  WriteLocation,
} from "../src/commands.js";
import { BingoMessage } from "../src/model.js";

const origin = "https://pickpocket.test";

const startingStory = Effect.gen(function* startingStory() {
  const card = yield* deal("city", Seed.make("k3x9qp"));
  const story = yield* Story.make(Bingo, { card, marks: freshMarks, origin });

  return { card, story };
});

it.effect(
  "tapping a square dabs it and writes the progress into the link",
  () =>
    Effect.gen(function* tapping() {
      const { card, story } = yield* startingStory;

      story
        .send(BingoMessage.TappedCell({ index: 0 }))
        .expectHas(
          WriteLocation.make({
            deck: "city",
            seed: card.seed,
            marks: freshMarks + 1,
          })
        )
        .resolve(WriteLocation, Component.noop);

      expect(isMarked(story.model.marks, 0)).toBe(true);
    })
);

it.effect("the free centre stays dabbed however often it's tapped", () =>
  Effect.gen(function* freeCentre() {
    const { story } = yield* startingStory;

    story
      .send(BingoMessage.TappedCell({ index: centreIndex }))
      .resolve(WriteLocation, Component.noop);

    expect(story.model.marks).toBe(freshMarks);
  })
);

it.effect("choosing another destination deals a fresh card for it", () =>
  Effect.gen(function* choosingDeck() {
    const { story } = yield* startingStory;
    const beachCard = yield* deal("beach", Seed.make("abc123"));

    story
      .send(BingoMessage.TappedCell({ index: 3 }))
      .resolve(WriteLocation, Component.noop)
      .send(BingoMessage.ChoseDeck({ deck: "beach" }))
      .expectHas(DealCard.make({ deck: "beach" }))
      .resolve(DealCard, BingoMessage.Dealt({ card: beachCard }))
      .resolve(WriteLocation, Component.noop);

    expect(story.model.card).toStrictEqual(beachCard);
    expect(story.model.marks).toBe(freshMarks);
  })
);

it.effect("choosing the destination you're already on does nothing", () =>
  Effect.gen(function* sameDeck() {
    const { story } = yield* startingStory;

    story.send(BingoMessage.ChoseDeck({ deck: "city" })).expectNone();
  })
);

it.effect(
  "shares the revised squares without marks and keeps checks on unchanged squares",
  () =>
    Effect.gen(function* sharingEdits() {
      const { card, story } = yield* startingStory;
      const changes = {
        name: "Montréal",
        edits: [[0, "Festival pass"]],
      } as const;

      story
        .send(BingoMessage.TappedCell({ index: 0 }))
        .resolve(WriteLocation, Component.noop)
        .send(BingoMessage.TappedCell({ index: 1 }))
        .resolve(WriteLocation, Component.noop)
        .send(BingoMessage.EditCard())
        .resolve(
          LoadSuggestions,
          BingoMessage.GotSuggestions({
            deck: card.deck,
            choices: ["Festival pass"],
          })
        )
        .send(BingoMessage.ChangedLabel({ index: 0, label: "Festival pass" }))
        .send(BingoMessage.ChangedName({ name: "  Montréal  " }))
        .send(BingoMessage.SaveEdits())
        .expectHas(
          WriteLocation.make({
            deck: card.deck,
            seed: card.seed,
            changes,
            marks: freshMarks + 2,
          })
        )
        .resolve(WriteLocation, Component.noop)
        .send(BingoMessage.ClickedShare())
        .expectHas(
          ShareCard.make({
            url: `${origin}/city/k3x9qp${cardFragment(changes)}`,
            title: "Pickpocket Bingo · Montréal",
          })
        )
        .resolve(ShareCard, BingoMessage.Shared({ note: "copied" }));

      expect(story.model.changes).toStrictEqual(changes);
      expect(story.model.editor).toBeNull();
      expect(story.model.marks).toBe(freshMarks + 2);
    })
);

it.effect(
  "retains a deal for Back, including a custom title, edits and a blackout",
  () =>
    Effect.gen(function* history() {
      const card = yield* deal("houston", Seed.make("2kv0c1tc"));
      const changes = {
        name: "Galveston",
        edits: [[0, "Ferry ticket"]],
      } as const;
      const story = yield* Story.make(Bingo, {
        card,
        changes,
        marks: fullCard,
        origin,
      });
      const next = yield* deal("houston", Seed.make("2j7gxhw9"));
      story
        .send(BingoMessage.ClickedNewCard())
        .resolve(DealCard, BingoMessage.Dealt({ card: next }))
        .expectHas(
          WriteLocation.make({
            deck: next.deck,
            seed: next.seed,
            marks: freshMarks,
            changes: { name: changes.name, edits: [] },
            previous: `/houston/2kv0c1tc${cardFragment(changes, fullCard)}`,
          })
        )
        .resolve(WriteLocation, Component.noop);
      expect(story.model.marks).toBe(freshMarks);
      expect(story.model.changes.edits).toStrictEqual([]);
      story
        .send(
          BingoMessage.Restored({
            card,
            changes,
            marks: fullCard,
            invalid: false,
          })
        )
        .expectHas(
          WriteLocation.make({
            deck: card.deck,
            seed: card.seed,
            marks: fullCard,
            changes,
          })
        )
        .resolve(WriteLocation, Component.noop);
      expect(story.model.changes).toStrictEqual(changes);
      expect(story.model.marks).toBe(fullCard);
      expect(story.model.card).toStrictEqual(card);
    })
);

it.effect(
  "ignores catalog responses that arrive after the editor is closed",
  () =>
    Effect.gen(function* lateChoices() {
      const { card, story } = yield* startingStory;
      story
        .send(BingoMessage.EditCard())
        .keepPending(LoadSuggestions)
        .send(BingoMessage.ChangedName({ name: "New name" }))
        .send(BingoMessage.CancelEdits())
        .resolve(
          LoadSuggestions,
          BingoMessage.GotSuggestions({
            deck: card.deck,
            choices: ["One choice"],
          })
        );
      expect(story.model.editor).toBeNull();
      expect(story.model.changes).toStrictEqual(noChanges);
    })
);
