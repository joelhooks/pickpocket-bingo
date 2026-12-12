import { expect, it } from "@effect/vitest";
import { freshMarks, isMarked } from "@pickpocket-bingo/game/bingo";
import { deal } from "@pickpocket-bingo/game/card";
import { centreIndex, Seed } from "@pickpocket-bingo/game/model";
import { Effect } from "effect";
import { Component } from "effect/ui";
import { Story } from "effect/ui/testing";

import { Bingo } from "../src/app.js";
import { DealCard, WriteLocation } from "../src/commands.js";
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
