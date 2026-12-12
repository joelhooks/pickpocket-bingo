import { Schema } from "effect";

import { deckIds } from "./catalog.js";

export { deckIds } from "./catalog.js";

export const DeckId = Schema.Literals(deckIds);
export type DeckIdValue = typeof DeckId.Type;

export const seedAlphabet = "0123456789abcdefghjkmnpqrstvwxyz";

export const seedLength = 8;

export const Seed = Schema.String.pipe(
  Schema.check(Schema.isPattern(/^[0-9a-hjkmnp-tv-z]{4,12}$/u)),
  Schema.brand("Seed")
);
export type SeedValue = typeof Seed.Type;

export const Square = Schema.Struct({
  id: Schema.String,
  text: Schema.String,
  pool: Schema.optionalKey(
    Schema.Literals(["local", "scene", "theme", "gear", "street"])
  ),
  tag: Schema.optionalKey(Schema.String),
});
export type SquareValue = typeof Square.Type;

export const Deck = Schema.Struct({
  id: DeckId,
  name: Schema.String,
  tagline: Schema.String,
  free: Square,
  squares: Schema.Array(Square),
});
export type DeckValue = typeof Deck.Type;

export const cardSize = 5;

export const cellCount = cardSize * cardSize;

export const centreIndex = Math.floor(cellCount / 2);

export const Card = Schema.Struct({
  deck: DeckId,
  seed: Seed,
  cells: Schema.Array(Square),
});
export type CardValue = typeof Card.Type;
