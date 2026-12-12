import { freshMarks, normalise, toggle } from "@pickpocket-bingo/game/bingo";
import { decks } from "@pickpocket-bingo/game/decks";
import { cardPath } from "@pickpocket-bingo/game/share";
import { Html } from "effect/ui/html";

import { DealCard, PrintCard, ShareCard, WriteLocation } from "./commands.js";
import { BingoMessage, BingoModel, BingoProps } from "./model.js";
import type { BingoModelValue } from "./model.js";
import { bingoView } from "./view.js";

const cardUrl = (model: BingoModelValue) =>
  new URL(cardPath(model.card), model.origin).href;

const writeLocation = (model: BingoModelValue) =>
  WriteLocation.make({
    deck: model.card.deck,
    seed: model.card.seed,
    marks: model.marks,
  });

export const Bingo = Html.component({
  name: "PickpocketBingo",
  props: BingoProps,
  model: BingoModel,
  message: BingoMessage,
}).make({
  init: ({ props }) => ({
    card: props.card,
    marks: normalise(props.marks),
    note: "none",
    origin: props.origin,
  }),
  update: ($, message) =>
    BingoMessage.match(message, {
      TappedCell: ({ index }) => {
        const next = {
          ...$.model,
          marks: toggle($.model.marks, index),
          note: "none" as const,
        };

        return $.evolve(next).run(writeLocation(next));
      },
      ChoseDeck: ({ deck }) =>
        deck === $.model.card.deck ? $.model : $.run(DealCard.make({ deck })),
      ClickedNewCard: () => $.run(DealCard.make({ deck: $.model.card.deck })),
      Dealt: ({ card }) => {
        const next = {
          ...$.model,
          card,
          marks: freshMarks,
          note: "none" as const,
        };

        return $.evolve(next).run(writeLocation(next));
      },
      ClickedShare: () =>
        $.run(
          ShareCard.make({
            url: cardUrl($.model),
            title: `Pickpocket Bingo: ${decks[$.model.card.deck].name}`,
          })
        ),
      Shared: ({ note }) => $.evolve({ note }),
      ClickedPrint: () => $.run(PrintCard.make({})),
    }),
  view: (h, model) => bingoView(h, model),
});
