import { Array as Arr, Effect, Order, Random } from "effect";

import { decks } from "./decks.js";
import {
  centreIndex,
  cellCount,
  Seed,
  seedAlphabet,
  seedLength,
} from "./model.js";
import type {
  CardValue,
  DeckIdValue,
  DeckValue,
  SeedValue,
  SquareValue,
} from "./model.js";

const dealVersion = "pb1";

const scoreSquare = (deck: DeckIdValue, seed: SeedValue, square: SquareValue) =>
  Random.next.pipe(
    Random.withSeed(`${dealVersion}:${deck}:${seed}:${square.id}`),
    Effect.map((score) => ({ score, square }))
  );

const byScore = Order.mapInput(
  Order.Number,
  (scored: { readonly score: number }) => scored.score
);

/**
 * Deals the card for a deck and seed. Each square gets its own seeded score
 * and the card takes the lowest scores, so a link keeps its card when squares
 * are added to the deck: a new square replaces at most one cell.
 */
export const dealDeck = Effect.fn("game.dealDeck")(function* dealDeck(
  { id: deck, free, squares }: DeckValue,
  seed: SeedValue
): Effect.fn.Return<CardValue> {
  const scored = yield* Effect.forEach(squares, (square) =>
    scoreSquare(deck, seed, square)
  );

  const picked = Arr.sort(scored, byScore)
    .slice(0, cellCount - 1)
    .map(({ square }) => square);

  const cells = [
    ...picked.slice(0, centreIndex),
    free,
    ...picked.slice(centreIndex),
  ];

  return { deck, seed, cells };
});

export const deal = (
  deck: DeckIdValue,
  seed: SeedValue
): Effect.Effect<CardValue> => dealDeck(decks[deck], seed);

const seedCharacter = Random.nextIntBetween(0, seedAlphabet.length - 1).pipe(
  Effect.map((index) => seedAlphabet.charAt(index))
);

export const newSeed: Effect.Effect<SeedValue> = Effect.replicateEffect(
  seedCharacter,
  seedLength
).pipe(Effect.map((characters) => Seed.make(characters.join(""))));
