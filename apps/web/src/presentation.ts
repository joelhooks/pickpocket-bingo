import { decks } from "@pickpocket-bingo/game/decks";
import {
  cardPath,
  cardFragment,
  Changes,
  changesFrom,
  visibleLabels,
} from "@pickpocket-bingo/game/share";
import { Schema } from "effect";

import type { BingoModelValue, EditorValue } from "./model.js";

export const cardTitle = ({ card, changes }: BingoModelValue) =>
  changes.name || decks[card.deck].name;

export const cardUrl = ({ card, origin, changes }: BingoModelValue) =>
  new URL(cardPath(card) + cardFragment(changes), origin).href;

export const editorError = (model: BingoModelValue, editor: EditorValue) => {
  const changes = changesFrom(model.card, editor.name, editor.labels);
  if (!Schema.is(Changes)(changes)) {
    return "Use a single line for each square and the location.";
  }
  const distinct = new Set(
    visibleLabels(model.card, changes).map((text) => text.toLowerCase())
  );
  if (distinct.size !== model.card.cells.length) {
    return "Two squares match. Give each one a different label.";
  }
  return "";
};
