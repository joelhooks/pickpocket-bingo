import { describe, expect, it } from "@effect/vitest";
import { Effect, Schema } from "effect";
import * as Arbitrary from "effect/Arbitrary";

import { deal, dealDeck, newSeed } from "../src/card.js";
import { decks } from "../src/decks.js";
import { cellCount, centreIndex, DeckId, deckIds, Seed } from "../src/model.js";
import type { DeckValue } from "../src/model.js";

const seeds = Arbitrary.schema(Seed);
const deckChoice = Arbitrary.schema(DeckId);

describe("the deck corpus", () => {
  it("every deck has enough distinct squares for a card", () => {
    for (const id of deckIds) {
      const { free, squares } = decks[id];
      const ids = new Set([free.id, ...squares.map((square) => square.id)]);

      expect(ids.size).toBe(squares.length + 1);
      expect(squares.length).toBeGreaterThanOrEqual(cellCount - 1);
    }
  });
});

describe("dealing", () => {
  it.prop(
    "a seed always deals the same card",
    { deck: deckChoice, seed: seeds },
    ({ deck, seed }) => {
      const first = Effect.runSync(deal(deck, seed));
      const second = Effect.runSync(deal(deck, seed));

      expect(second).toStrictEqual(first);
    }
  );

  it.prop(
    "a card holds 25 distinct squares with the deck's free square in the centre",
    { deck: deckChoice, seed: seeds },
    ({ deck, seed }) => {
      const { cells } = Effect.runSync(deal(deck, seed));
      const deckSquares = new Set(decks[deck].squares.map(({ id }) => id));

      expect(cells).toHaveLength(cellCount);
      expect(new Set(cells.map(({ id }) => id)).size).toBe(cellCount);
      expect(cells[centreIndex]).toStrictEqual(decks[deck].free);
      expect(
        cells.every(
          (cell, index) => index === centreIndex || deckSquares.has(cell.id)
        )
      ).toBe(true);
    }
  );

  it.prop(
    "adding a square to a deck changes at most one cell of an existing card",
    { deck: deckChoice, seed: seeds },
    ({ deck, seed }) => {
      const before = Effect.runSync(deal(deck, seed));
      const grown: DeckValue = {
        ...decks[deck],
        squares: [
          ...decks[deck].squares,
          { id: `new-square-${seed}`, text: "A brand new crime" },
        ],
      };
      const after = Effect.runSync(dealDeck(grown, seed));
      const kept = new Set(before.cells.map(({ id }) => id));

      expect(
        after.cells.filter(({ id }) => !kept.has(id)).length
      ).toBeLessThanOrEqual(1);
    }
  );

  it.effect("new seeds decode as seeds", () =>
    Effect.gen(function* newSeedsDecode() {
      const seed = yield* newSeed;

      expect(Schema.is(Seed)(seed)).toBe(true);
    })
  );
});
