import {
  freshMarks,
  isMarked,
  normalise,
  toggle,
} from "@pickpocket-bingo/game/bingo";
import {
  cardFragment,
  cardPath,
  changesFrom,
  hasChanges,
  noChanges,
  visibleLabels,
} from "@pickpocket-bingo/game/share";
import { Html } from "effect/ui/html";

import {
  cardHistory,
  DealCard,
  LoadSuggestions,
  PrintCard,
  ShareCard,
  WriteLocation,
} from "./commands.js";
import { BingoMessage, BingoModel, BingoProps } from "./model.js";
import type { BingoModelValue } from "./model.js";
import { cardTitle, cardUrl, editorError } from "./presentation.js";
import { bingoView } from "./view.js";

const writeLocation = (model: BingoModelValue, previous?: BingoModelValue) =>
  WriteLocation.make({
    deck: model.card.deck,
    seed: model.card.seed,
    marks: model.marks,
    ...(hasChanges(model.changes) ? { changes: model.changes } : {}),
    ...(previous === undefined
      ? {}
      : {
          previous:
            cardPath(previous.card) +
            cardFragment(previous.changes, previous.marks),
        }),
  });

const savedEdits = (model: BingoModelValue) => {
  const { card, editor } = model;
  if (editor === null || editorError(model, editor) !== "") {
    return model;
  }
  const changes = changesFrom(card, editor.name, editor.labels);
  const before = visibleLabels(card, model.changes);
  let { marks } = model;
  for (const [index, label] of visibleLabels(card, changes).entries()) {
    if (before[index] !== label && isMarked(marks, index)) {
      marks = toggle(marks, index);
    }
  }
  return { ...model, changes, marks, editor: null, note: "none" as const };
};

export const Bingo = Html.component({
  name: "PickpocketBingo",
  props: BingoProps,
  model: BingoModel,
  message: BingoMessage,
}).make({
  init: ({ props }) => ({
    card: props.card,
    marks: normalise(props.marks),
    note: props.invalid === true ? "invalid" : "none",
    origin: props.origin,
    changes: props.changes ?? noChanges,
    editor: null,
    instructions: false,
  }),
  subscriptions: ({ props }) => [cardHistory(props.card)],
  update: ($, message) => {
    const { model } = $;
    const { card, editor } = model;
    const commit = (next: BingoModelValue, previous?: BingoModelValue) =>
      $.evolve(next).run(writeLocation(next, previous));
    return BingoMessage.match(message, {
      TappedCell: ({ index }) =>
        commit({ ...model, marks: toggle(model.marks, index), note: "none" }),
      ResetMarks: () => commit({ ...model, marks: freshMarks, note: "none" }),
      ChoseDeck: ({ deck }) =>
        deck === card.deck ? model : $.run(DealCard.make({ deck })),
      ClickedNewCard: () => $.run(DealCard.make({ deck: card.deck })),
      Dealt: ({ card: next }) =>
        commit(
          {
            ...model,
            card: next,
            marks: freshMarks,
            note: "none",
            editor: null,
            changes:
              next.deck === card.deck
                ? { ...noChanges, name: model.changes.name }
                : noChanges,
          },
          model
        ),
      Restored: ({ card: restored, changes, marks, invalid }) =>
        commit({
          ...model,
          card: restored,
          changes,
          marks,
          note: invalid ? "invalid" : "none",
          editor: null,
          instructions: false,
        }),
      ClickedShare: () =>
        $.run(
          ShareCard.make({
            url: cardUrl(model),
            title: `Pickpocket Bingo · ${cardTitle(model)}`,
          })
        ),
      Shared: ({ note }) => $.evolve({ note }),
      ClickedPrint: () => $.run(PrintCard.make({})),
      EditCard: () =>
        $.evolve({
          editor: {
            name: model.changes.name,
            labels: visibleLabels(card, model.changes),
            choices: [],
          },
          note: "none",
        }).run(LoadSuggestions.make({ deck: card.deck, origin: model.origin })),
      GotSuggestions: ({ deck, choices }) =>
        editor !== null && card.deck === deck
          ? $.evolve({ editor: { ...editor, choices } })
          : model,
      ChangedName: ({ name }) =>
        editor === null ? model : $.evolve({ editor: { ...editor, name } }),
      ChangedLabel: ({ index, label }) =>
        editor === null
          ? model
          : $.evolve({
              editor: {
                ...editor,
                labels: editor.labels.map((s, i) => (i === index ? label : s)),
              },
            }),
      SaveEdits: () => commit(savedEdits(model)),
      CancelEdits: () => $.evolve({ editor: null }),
      ShowInstructions: ({ open }) => $.evolve({ instructions: open }),
    });
  },
  view: (h, model) => bingoView(h, model),
});
