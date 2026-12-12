import {
  cellsInLines,
  completedLines,
  isBlackout,
  isMarked,
  markedCount,
} from "@pickpocket-bingo/game/bingo";
import { decks } from "@pickpocket-bingo/game/decks";
import { centreIndex, deckIds } from "@pickpocket-bingo/game/model";
import { cardPath } from "@pickpocket-bingo/game/share";
import type { Html } from "effect/ui/html";

import { BingoMessage } from "./model.js";
import type {
  BingoMessageValue,
  BingoModelValue,
  ShareNoteValue,
} from "./model.js";

type BingoHtml = Html.H<BingoMessageValue>;

const headerLetters = ["C", "R", "I", "M", "E"];

const progressLine = (marks: number) => {
  const lines = completedLines(marks).length;
  const done = markedCount(marks) - 1;

  if (isBlackout(marks)) {
    return "Blackout. Leave the country tonight.";
  }

  if (lines > 1) {
    return `${lines} lines. You're a menace.`;
  }

  if (lines === 1) {
    return "Bingo. Act natural.";
  }

  return done === 0
    ? "Tap a square once you've done it. Or once you've got away with it."
    : `${done} of 24 done. Keep your head down.`;
};

const shareLine: Record<ShareNoteValue, string> = {
  none: "",
  copied: "Link copied. Send it to your accomplice.",
  shared: "Sent. Your accomplice has the same card now.",
  failed: "Couldn't copy it. The link is in your address bar.",
};

const deckPicker = (h: BingoHtml, model: BingoModelValue) =>
  h.nav
    .class("decks")
    .attr("aria-label", "Where are you going?")
    .children(
      ...deckIds.map((id) =>
        h.button
          .key(id)
          .attr("type", "button")
          .attr("aria-pressed", id === model.card.deck ? "true" : "false")
          .class("deck")
          .on("click", BingoMessage.ChoseDeck({ deck: id }))
          .children(decks[id].name)
      )
    );

const cell = (
  h: BingoHtml,
  model: BingoModelValue,
  inLine: ReadonlySet<number>,
  index: number
) => {
  const square = model.card.cells[index];
  const marked = isMarked(model.marks, index);
  const free = index === centreIndex;

  return h.button
    .key(`${model.card.seed}:${index}`)
    .attr("type", "button")
    .attr("aria-pressed", marked ? "true" : "false")
    .attr("aria-disabled", free ? "true" : "false")
    .class(
      "cell",
      marked && "marked",
      inLine.has(index) && "won",
      free && "free"
    )
    .on("click", BingoMessage.TappedCell({ index }))
    .children(
      h.span
        .class("cell-text")
        .children(free ? `Free: ${square?.text ?? ""}` : (square?.text ?? ""))
    );
};

export const bingoView = (h: BingoHtml, model: BingoModelValue) => {
  const deck = decks[model.card.deck];
  const inLine = cellsInLines(model.marks);

  return h.main.class("page").children(
    h.header
      .class("masthead")
      .children(
        h.h1.children("Pickpocket Bingo"),
        h.p
          .class("lede")
          .children("Petty crime dares for your holiday. Five in a row wins.")
      ),
    deckPicker(h, model),
    h.section
      .class("card")
      .attr("aria-label", `${deck.name} card ${model.card.seed}`)
      .children(
        h.div
          .class("card-head")
          .children(
            h.h2.children(deck.name),
            h.p.class("tagline").children(deck.tagline)
          ),
        h.div
          .class("letters")
          .attr("aria-hidden", "true")
          .children(...headerLetters.map((letter) => h.span.children(letter))),
        h.div
          .class("grid")
          .children(
            ...model.card.cells.map((_, index) => cell(h, model, inLine, index))
          ),
        h.p
          .class("card-foot")
          .children(`${new URL(model.origin).host}${cardPath(model.card)}`)
      ),
    h.p
      .class(completedLines(model.marks).length > 0 ? "status won" : "status")
      .attr("aria-live", "polite")
      .children(progressLine(model.marks)),
    h.div
      .class("actions")
      .children(
        h.button
          .attr("type", "button")
          .class("primary")
          .on("click", BingoMessage.ClickedNewCard())
          .children("Deal a new card"),
        h.button
          .attr("type", "button")
          .on("click", BingoMessage.ClickedShare())
          .children("Share this card"),
        h.button
          .attr("type", "button")
          .on("click", BingoMessage.ClickedPrint())
          .children("Print")
      ),
    h.p
      .class("share-note")
      .attr("aria-live", "polite")
      .children(shareLine[model.note]),
    h.footer.children(
      "A joke. Please don't actually do crimes. Return the bathrobe."
    )
  );
};
