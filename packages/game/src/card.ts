import { Array as Arr, Effect, Order, Random } from "effect";

import { places } from "./catalog.js";
import type { Pool } from "./catalog.js";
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

// Six-character links from the original four decks predate city editions.
const isOriginal = (id: DeckIdValue, seed: SeedValue) =>
  seed.length === 6 && "original" in places[id];

const quota: Readonly<Record<Pool, number>> = {
  local: 10,
  scene: 2,
  theme: 4,
  gear: 6,
  street: 2,
};

const scoreSquare = (deck: DeckIdValue, seed: SeedValue, square: SquareValue) =>
  Random.next.pipe(
    Random.withSeed(
      `${isOriginal(deck, seed) ? "pb1" : "pb2"}:${deck}:${seed}:${square.id}`
    ),
    Effect.map((score) => ({ score, square }))
  );

const byScore = Order.mapInput(
  Order.Number,
  (scored: { readonly score: number }) => scored.score
);

// Rank independently within each pool. Shuffle separately so that small
// pools with higher inclusion rates do not cluster at the end of the card.
export const dealDeck = Effect.fn("game.dealDeck")(function* dealDeck(
  { id: deck, free, squares }: DeckValue,
  seed: SeedValue
): Effect.fn.Return<CardValue> {
  const original = isOriginal(deck, seed);
  const eligible = original
    ? squares.filter(({ pool }) => pool === "local" || pool === "scene")
    : squares;
  const scored = yield* Effect.forEach(eligible, (square) =>
    scoreSquare(deck, seed, square)
  );

  const remaining = { ...quota };
  const picked = Arr.sort(scored, byScore)
    .filter(({ square }) => {
      if (original) {
        return true;
      }
      const pool = square.pool ?? "local";
      if (remaining[pool] === 0) {
        return false;
      }
      remaining[pool] -= 1;
      return true;
    })
    .slice(0, cellCount - 1)
    .map(({ square }) => square);

  const ordered = original
    ? picked
    : yield* Random.shuffle(picked).pipe(
        Random.withSeed(`pb2:layout:${deck}:${seed}`)
      );
  const cells = [
    ...ordered.slice(0, centreIndex),
    free,
    ...ordered.slice(centreIndex),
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
  seedLength - 1
).pipe(Effect.map((characters) => Seed.make(`2${characters.join("")}`)));
