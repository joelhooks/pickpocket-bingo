import { Option, Schema } from "effect";

import { freshMarks, normalise } from "./bingo.js";
import type { Marks } from "./bingo.js";
import type { CardValue } from "./model.js";
import { cellCount, centreIndex, DeckId, Seed } from "./model.js";

export const CardLink = Schema.Struct({
  deck: DeckId,
  seed: Seed,
});
export type CardLinkValue = typeof CardLink.Type;

const decodeLink = Schema.decodeUnknownOption(CardLink);

/** The path a card lives at, e.g. `/city/k3x9qp`. The same path always deals the same card. */
export const cardPath = ({ deck, seed }: CardLinkValue) => `/${deck}/${seed}`;

export const parseCardPath = (
  pathname: string
): Option.Option<CardLinkValue> => {
  const [deck, seed, ...rest] = pathname
    .split("/")
    .filter((part) => part !== "");

  return rest.length > 0 ? Option.none() : decodeLink({ deck, seed });
};

/** Progress rides in the hash so a reload keeps it but a shared path starts fresh. */
export const marksHash = (marks: Marks) =>
  normalise(marks) === freshMarks ? "" : `#${normalise(marks).toString(36)}`;

export const parseMarksHash = (hash: string): Marks => {
  const digits = hash.replace(/^#/u, "");
  const parsed = /^[0-9a-z]{1,6}$/u.test(digits)
    ? Number.parseInt(digits, 36)
    : freshMarks;

  return normalise(Number.isFinite(parsed) ? parsed : freshMarks);
};

// Custom text stays in the URL fragment. It never goes to the Worker, D1,
// analytics or a social preview. Send only differences from the seeded card.
export const maxTitle = 42;
export const maxLabel = 36;
const singleLine = Schema.String.check(
  Schema.isTrimmed(),
  Schema.isPattern(/^[^\p{Cc}]*$/u)
);
export const Label = singleLine.check(
  Schema.isNonEmpty(),
  Schema.isMaxLength(maxLabel)
);
export const Changes = Schema.Struct({
  name: singleLine.check(Schema.isMaxLength(maxTitle)),
  edits: Schema.Array(
    Schema.Tuple([
      Schema.Int.check(
        Schema.isBetween({ minimum: 0, maximum: cellCount - 1 }),
        Schema.makeFilter((index) => index !== centreIndex)
      ),
      Label,
    ])
  ).check(
    Schema.isMaxLength(cellCount - 1),
    Schema.makeFilter(
      (entries) =>
        new Set(entries.map(([index]) => index)).size === entries.length
    )
  ),
});
export type ChangesValue = typeof Changes.Type;
export const noChanges: ChangesValue = { name: "", edits: [] };
export const hasChanges = (changes: ChangesValue) =>
  changes.name !== "" || changes.edits.length > 0;
const wire = Schema.StringFromBase64Url.pipe(
  Schema.decodeTo(Schema.fromJsonString(Changes))
);
const encodeChanges = Schema.encodeSync(wire);
const decodeChanges = Schema.decodeUnknownOption(wire);

export const cardFragment = (
  changes: ChangesValue,
  marks: Marks = freshMarks
) => {
  const progress = marksHash(marks);
  if (!hasChanges(changes)) {
    return progress;
  }
  return `#v1.${encodeChanges(changes)}${progress.replace("#", ".")}`;
};

export const parseFragment = (hash: string) => {
  if (!hash.startsWith("#v1.")) {
    return { changes: noChanges, marks: parseMarksHash(hash), invalid: false };
  }
  const [, data, progress, ...extra] = hash.slice(0, 8192).split(".");
  const changes = decodeChanges(data);
  if (hash.length > 8192 || extra.length > 0 || Option.isNone(changes)) {
    return { changes: noChanges, marks: freshMarks, invalid: true };
  }
  return {
    changes: changes.value,
    marks: parseMarksHash(progress ?? ""),
    invalid: false,
  };
};

export const visibleLabels = (card: CardValue, changes: ChangesValue) => {
  const overrides = new Map(changes.edits);
  return card.cells.map((cell, index) => overrides.get(index) ?? cell.text);
};

export const changesFrom = (
  card: CardValue,
  name: string,
  labels: readonly string[]
): ChangesValue => ({
  name: name.trim(),
  edits: card.cells.flatMap((cell, index): (readonly [number, string])[] => {
    const label = labels[index]?.trim();
    return label === undefined ||
      label === "" ||
      index === centreIndex ||
      label === cell.text
      ? []
      : [[index, label]];
  }),
});
