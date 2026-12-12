import { Record } from "effect";

import { entriesFor, places } from "./catalog.js";
import type { DeckIdValue, DeckValue } from "./model.js";

export const decks = Record.map(places, (place, id): DeckValue => ({
  id,
  name: place.name,
  tagline: place.description,
  free: {
    id: "original" in place ? place.original.center : "free",
    text: "Free",
  },
  squares: entriesFor(id),
}));

export const defaultDeck: DeckIdValue = "anywhere";
