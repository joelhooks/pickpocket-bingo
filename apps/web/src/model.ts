import { Card, DeckId } from "@pickpocket-bingo/game/model";
import { Changes, Label } from "@pickpocket-bingo/game/share";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";

export const ShareNote = Schema.Literals([
  "none",
  "copied",
  "shared",
  "failed",
  "invalid",
]);
export type ShareNoteValue = typeof ShareNote.Type;

const base = {
  card: Card,
  marks: Schema.Finite,
  origin: Schema.String,
};
export const BingoProps = Schema.Struct({
  ...base,
  changes: Schema.optionalKey(Changes),
  invalid: Schema.optionalKey(Schema.Boolean),
});
export type BingoPropsValue = typeof BingoProps.Type;

export const Suggestions = Schema.Array(Label).check(Schema.isMaxLength(1000));
const Editor = Schema.Struct({
  name: Schema.String,
  labels: Schema.Array(Schema.String),
  choices: Suggestions,
});
export type EditorValue = typeof Editor.Type;

export const BingoModel = Schema.Struct({
  ...base,
  changes: Changes,
  note: ShareNote,
  editor: Schema.NullOr(Editor),
  instructions: Schema.Boolean,
});
export type BingoModelValue = typeof BingoModel.Type;

export const BingoMessage = UiSchema.TaggedEnum({
  TappedCell: { index: Schema.Finite },
  ChoseDeck: { deck: DeckId },
  ClickedNewCard: {},
  Dealt: { card: Card },
  Restored: {
    card: Card,
    changes: Changes,
    marks: Schema.Finite,
    invalid: Schema.Boolean,
  },
  ClickedShare: {},
  Shared: { note: ShareNote },
  ClickedPrint: {},
  EditCard: {},
  ChangedName: { name: Schema.String },
  ChangedLabel: { index: Schema.Int, label: Schema.String },
  GotSuggestions: { deck: DeckId, choices: Suggestions },
  SaveEdits: {},
  CancelEdits: {},
  ResetMarks: {},
  ShowInstructions: { open: Schema.Boolean },
});
export type BingoMessageValue = typeof BingoMessage.Type;
