import { Card, DeckId } from "@pickpocket-bingo/game/model";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";

export const ShareNote = Schema.Literals([
  "none",
  "copied",
  "shared",
  "failed",
]);
export type ShareNoteValue = typeof ShareNote.Type;

export const BingoProps = Schema.Struct({
  card: Card,
  marks: Schema.Finite,
  origin: Schema.String,
});
export type BingoPropsValue = typeof BingoProps.Type;

export const BingoModel = Schema.Struct({
  card: Card,
  marks: Schema.Finite,
  note: ShareNote,
  origin: Schema.String,
});
export type BingoModelValue = typeof BingoModel.Type;

export const BingoMessage = UiSchema.TaggedEnum({
  TappedCell: { index: Schema.Finite },
  ChoseDeck: { deck: DeckId },
  ClickedNewCard: {},
  Dealt: { card: Card },
  ClickedShare: {},
  Shared: { note: ShareNote },
  ClickedPrint: {},
});
export type BingoMessageValue = typeof BingoMessage.Type;
