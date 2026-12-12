import {
  cellsInLines,
  completedLines,
  isBlackout,
  isMarked,
  markedCount,
} from "@pickpocket-bingo/game/bingo";
import { catalog, deckIds, places } from "@pickpocket-bingo/game/catalog";
import { defaultDeck } from "@pickpocket-bingo/game/decks";
import { centreIndex, DeckId } from "@pickpocket-bingo/game/model";
import {
  cardPath,
  hasChanges,
  maxLabel,
  maxTitle,
  visibleLabels,
} from "@pickpocket-bingo/game/share";
import { Schema } from "effect";

import { BingoMessage as Msg } from "./model.js";
import type {
  BingoModelValue as Model,
  EditorValue,
  ShareNoteValue,
} from "./model.js";
import { cardTitle, cardUrl, editorError } from "./presentation.js";
import { icon, symbolFor } from "./symbols.js";
import type { BingoHtml } from "./symbols.js";

const titleFor = (id: typeof DeckId.Type) => places[id].name;
const destinations = deckIds.toSorted((a, b) =>
  titleFor(a).localeCompare(titleFor(b), "en")
);
const regions = [
  "Travel",
  "Europe",
  "United States",
  "Canada",
  "Latin America",
  "Africa",
  "Asia",
  "Oceania",
];
const groups = regions.map((region) => ({
  name: region === "Travel" ? "Trip types" : region,
  ids: destinations.filter((id) => places[id].region === region),
}));
const isDeck = Schema.is(DeckId);

const shareLine: Record<ShareNoteValue, string> = {
  none: "",
  copied: "Link copied. Same squares, separate marks.",
  shared: "Card shared.",
  failed: "Copy this link to share the card.",
  invalid: "This edit link is incomplete. Showing the original card.",
};

const picker = (h: BingoHtml, model: Model) =>
  h.label.class("picker").children(
    h.span.class("caption").children("Destination"),
    h.span.class("select-wrap").children(
      icon(h, "map-pin"),
      h.select
        .attr("aria-label", "Destination")
        .value(model.card.deck)
        .on("change", ({ value }) =>
          isDeck(value) ? Msg.ChoseDeck({ deck: value }) : undefined
        )
        .children(
          ...groups.map(({ name, ids }) =>
            h.optgroup.attr("label", name).children(
              ...ids.map((id) =>
                h.option
                  .key(id)
                  .attr("value", id)
                  .selected(id === model.card.deck)
                  .children(titleFor(id))
              )
            )
          )
        ),
      icon(h, "chevron-down")
    )
  );

const smallAction = (
  h: BingoHtml,
  name: string,
  label: string,
  action: typeof Msg.Type
) =>
  h.button
    .class("link-action")
    .attr("type", "button")
    .on("click", action)
    .children(icon(h, name), label);

const actionPanel = (h: BingoHtml, model: Model) =>
  h.div.class("controls").children(
    picker(h, model),
    h.div
      .class("actions")
      .children(
        h.button
          .attr("type", "button")
          .class("action deal")
          .on("click", Msg.ClickedNewCard())
          .children(icon(h, "shuffle"), "New card"),
        h.button
          .attr("type", "button")
          .class("action share")
          .on("click", Msg.ClickedShare())
          .children(icon(h, "share-2"), "Share card")
      ),
    h.div
      .class("tools")
      .children(
        smallAction(h, "square-pen", "Edit card", Msg.EditCard()),
        smallAction(h, "printer", "Print", Msg.ClickedPrint()),
        smallAction(
          h,
          "circle-help",
          "How to play",
          Msg.ShowInstructions({ open: true })
        )
      ),
    h.div
      .class("notice")
      .attr("role", "status")
      .children(
        shareLine[model.note],
        model.note === "failed"
          ? h.input
              .attr("readonly", "")
              .attr("aria-label", "Card link")
              .value(cardUrl(model))
          : null
      )
  );

const warning = (h: BingoHtml, model: Model) => {
  const { region } = places[model.card.deck];
  const houston =
    model.card.deck === "houston" || /\bhouston\b/iu.test(model.changes.name);
  if (!houston && region !== "United States") {
    return null;
  }
  return h.aside
    .class("warning")
    .children(
      icon(h, "triangle-alert"),
      h.div.children(
        h.strong.children("Maybe don’t do that here."),
        h.span.children(
          houston
            ? "Houston, Texas. People may be armed. Never approach or confront anyone."
            : "People may be armed. Keep your distance and leave strangers alone."
        )
      )
    );
};

const cell = (
  h: BingoHtml,
  model: Model,
  inLine: ReadonlySet<number>,
  index: number,
  label: string
) => {
  const marked = isMarked(model.marks, index);
  const free = index === centreIndex;
  return h.button
    .key(`${model.card.seed}-${index}`)
    .attr("type", "button")
    .attr("aria-pressed", marked ? "true" : "false")
    .attr("aria-disabled", free ? "true" : "false")
    .attr("aria-label", free ? "Free space" : label)
    .class(
      "cell",
      marked && "marked",
      free && "free",
      inLine.has(index) && "won",
      label.length > 22 && "long"
    )
    .on("click", Msg.TappedCell({ index }))
    .children(
      free
        ? h.span.class("free-stamp").children("Free")
        : icon(h, symbolFor(label)),
      free ? null : h.span.class("cell-text").children(label)
    );
};

const gameStatus = (h: BingoHtml, model: Model) => {
  const { marks } = model;
  const count = markedCount(marks) - 1;
  const lines = completedLines(marks).length;
  const win = lines > 0;
  const result = isBlackout(marks)
    ? "Blackout"
    : `Bingo${lines > 1 ? ` × ${lines}` : ""}`;
  return h.div.class("progress", win && "success").children(
    h.div
      .attr("role", "status")
      .children(
        win ? h.strong.children(result) : null,
        h.span.children(`${count} / 24 marked`)
      ),
    h.div
      .class("meter")
      .attr("aria-hidden", "true")
      .children(
        ...Array.from({ length: 24 }, (_, i) => h.i.class(i < count && "inked"))
      ),
    h.button
      .attr("type", "button")
      .attr("aria-label", "Clear marks")
      .class("clear")
      .attr("aria-disabled", count === 0 ? "true" : "false")
      .on("click", Msg.ResetMarks())
      .children(icon(h, "rotate-ccw"), "Reset")
  );
};

const board = (h: BingoHtml, model: Model) => {
  const title = cardTitle(model);
  const line = cellsInLines(model.marks);
  return h.section
    .class("sheet")
    .attr("aria-label", `${title} bingo card ${model.card.seed}`)
    .children(
      h.header
        .class("sheet-head")
        .children(
          h.h2.class(title.length > 22 && "short-title").children(title),
          h.div
            .class("serial")
            .children(
              h.span.class("barcode").attr("aria-hidden", "true"),
              "№ ",
              model.card.seed
            )
        ),
      h.div.class("board").children(
        h.div
          .class("letters")
          .attr("aria-hidden", "true")
          .children(
            ...["B", "I", "N", "G", "O"].map((letter) =>
              h.span.children(letter)
            )
          ),
        h.div
          .class("grid")
          .children(
            ...visibleLabels(model.card, model.changes).map((label, index) =>
              cell(h, model, line, index, label)
            )
          )
      ),
      gameStatus(h, model),
      h.p
        .class("print-only")
        .children(
          hasChanges(model.changes)
            ? "Custom card · pickpocketbingo.com"
            : `pickpocketbingo.com${cardPath(model.card)}`
        )
    );
};

const editor = (h: BingoHtml, model: Model, draft: EditorValue) => {
  const error = editorError(model, draft);
  return h.dialog
    .class("modal editor")
    .attr("aria-labelledby", "edit-title")
    .modal(true)
    .on("cancel", Msg.CancelEdits())
    .children(
      h.form.on("submit", Msg.SaveEdits()).children(
        h.div
          .class("modal-head")
          .children(
            h.h2.id("edit-title").children("Edit card"),
            smallAction(h, "x", "Cancel", Msg.CancelEdits())
          ),
        h.div.class("modal-body").children(
          h.label.class("title-input").children(
            "Custom location or title",
            h.input
              .attr("placeholder", titleFor(model.card.deck))
              .attr("maxlength", String(maxTitle))
              .value(draft.name)
              .on("input", ({ value }) => Msg.ChangedName({ name: value }))
          ),
          h.p.children(
            "Type your own squares or clear a field to browse suggestions. Blank fields keep the original label."
          ),
          h.datalist
            .id("suggestions")
            .children(
              ...draft.choices.map((choice) => h.option.attr("value", choice))
            ),
          h.div.class("edit-grid").children(
            ...draft.labels.flatMap((label, i) =>
              i === centreIndex
                ? []
                : [
                    h.label.key(String(i)).children(
                      h.span
                        .attr("aria-hidden", "true")
                        .children(
                          String(i < centreIndex ? i + 1 : i).padStart(2, "0")
                        ),
                      h.input
                        .attr(
                          "aria-label",
                          `Square ${i < centreIndex ? i + 1 : i}`
                        )
                        .attr("maxlength", String(maxLabel))
                        .attr("placeholder", model.card.cells[i]?.text ?? "")
                        .attr("autocomplete", "off")
                        .attr("list", "suggestions")
                        .value(label)
                        .on("input", ({ value }) =>
                          Msg.ChangedLabel({ index: i, label: value })
                        )
                    ),
                  ]
            )
          )
        ),
        h.div.class("modal-foot").children(
          error === ""
            ? h.p.children("Anyone with your link can read your edits.")
            : h.p.attr("role", "alert").children(error),
          h.button
            .attr("type", "submit")
            .class("action deal")
            .attr("aria-disabled", error === "" ? "false" : "true")
            .children("Save card")
        )
      )
    );
};

const rules = (h: BingoHtml) =>
  h.dialog
    .class("modal instructions")
    .attr("aria-labelledby", "rules-title")
    .modal(true)
    .on("cancel", Msg.ShowInstructions({ open: false }))
    .children(
      h.div
        .class("modal-head")
        .children(
          h.h2.id("rules-title").children("How to play"),
          smallAction(h, "x", "Close", Msg.ShowInstructions({ open: false }))
        ),
      h.ol.children(
        h.li.children(
          h.strong.children("Pick a destination."),
          " Choose a city or trip type. Use Edit card to add your own location and squares."
        ),
        h.li.children(
          h.strong.children("Share one card."),
          " Everyone gets the same layout and marks it independently. You can also print copies."
        ),
        h.li.children(
          h.strong.children("Watch the street."),
          " Tap a square when you spot an item on a passing tourist or a sign of damage already there. Tap again to undo."
        ),
        h.li.children(
          h.strong.children("Get five in a row."),
          " Across, down, or diagonally. The center is free. Mark all 24 for a blackout."
        )
      ),
      h.p.children(
        "This is a game of observation. Don’t touch other people or their property."
      )
    );

const destinationLinks = (h: BingoHtml, model: Model) => {
  const { deck } = model.card;
  const name = titleFor(deck);
  return h.section
    .class("guide")
    .children(
      h.h2.children(
        deck === defaultDeck
          ? "Make your own travel bingo card"
          : `${name} travel bingo`
      ),
      h.p.children(places[deck].description),
      h.p.children(
        "Choose a destination, then edit any of the 24 squares. Share the same card with friends or print a copy for each person. No account required."
      ),
      h.details.children(
        h.summary.children(
          `Browse ${deckIds.length - 4} cities and 4 trip types`,
          icon(h, "chevron-down")
        ),
        h.nav
          .attr("aria-label", "All destinations")
          .children(
            ...groups.map(({ name: region, ids }) =>
              h.div.children(
                h.h3.children(region),
                ...ids.map((id) =>
                  h.a
                    .attr("href", id === defaultDeck ? "/" : `/${id}`)
                    .children(titleFor(id))
                )
              )
            )
          )
      )
    );
};

export const disclaimer =
  "This game is parody. Stealing is wrong. Don’t steal, damage property or harass anyone. Check local laws. You’re responsible for your actions. We accept no liability for what you do.";

export const bingoView = (h: BingoHtml, model: Model) =>
  h.main
    .class("page")
    .children(
      h.div
        .class("play")
        .children(
          h.div
            .class("panel")
            .children(
              h.header
                .class("identity")
                .children(
                  h.p
                    .class("eyebrow")
                    .children(
                      h.span.class("target").attr("aria-hidden", "true"),
                      "Travel bingo card generator"
                    ),
                  h.h1.children(
                    h.span.class("line-top").children("Pickpocket"),
                    " ",
                    h.span.class("line-bottom").children("Bingo")
                  ),
                  h.p
                    .class("lede")
                    .children("Spot it. Mark it. Five in a row wins.")
                ),
              actionPanel(h, model),
              warning(h, model)
            ),
          board(h, model)
        ),
      destinationLinks(h, model),
      h.footer.children(
        h.p.children(disclaimer),
        h.span
          .class("count")
          .children(`${catalog.length.toLocaleString("en-US")} squares`)
      ),
      model.editor === null ? null : editor(h, model, model.editor),
      model.instructions ? rules(h) : null
    );
