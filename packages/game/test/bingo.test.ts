import { describe, expect, it } from "@effect/vitest";
import { Option, Schema } from "effect";
import * as Arbitrary from "effect/Arbitrary";

import {
  completedLines,
  freshMarks,
  fullCard,
  isBlackout,
  isMarked,
  lines,
  toggle,
} from "../src/bingo.js";
import {
  cardSize,
  cellCount,
  centreIndex,
  DeckId,
  Seed,
} from "../src/model.js";
import {
  cardPath,
  marksHash,
  parseCardPath,
  parseMarksHash,
} from "../src/share.js";

const cellIndex = Arbitrary.schema(
  Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: cellCount - 1 }))
);
const taps = Arbitrary.schema(
  Schema.Array(
    Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: cellCount - 1 }))
  )
);

const tapAll = (cells: readonly number[]) => {
  let marks = freshMarks;

  for (const index of cells) {
    marks = toggle(marks, index);
  }

  return marks;
};

const markAll = (cells: readonly number[]) => {
  let marks = freshMarks;

  for (const index of cells) {
    marks = isMarked(marks, index) ? marks : toggle(marks, index);
  }

  return marks;
};

describe("bingo lines", () => {
  it("there are twelve lines of five", () => {
    expect(lines).toHaveLength(cardSize * 2 + 2);
  });

  it("a fresh card has the free centre marked and no bingo", () => {
    expect(isMarked(freshMarks, centreIndex)).toBe(true);
    expect(completedLines(freshMarks)).toHaveLength(0);
  });

  it("the middle row, middle column and both diagonals need only four taps", () => {
    const throughCentre = lines.filter((line) => line.includes(centreIndex));

    expect(throughCentre).toHaveLength(4);
  });

  it("marking every cell of a row makes a bingo", () => {
    expect(completedLines(markAll([0, 1, 2, 3, 4]))).toHaveLength(1);
  });

  it("marking every cell is a blackout with every line complete", () => {
    const all = markAll(Array.from({ length: cellCount }, (_, index) => index));

    expect(all).toBe(fullCard);
    expect(isBlackout(all)).toBe(true);
    expect(completedLines(all)).toHaveLength(lines.length);
  });

  it.prop(
    "tapping a cell twice puts it back",
    { index: cellIndex },
    ({ index }) => {
      expect(toggle(toggle(freshMarks, index), index)).toBe(freshMarks);
    }
  );

  it.prop("the free centre can't be unmarked", { taps }, ({ taps: tapped }) => {
    const marks = tapAll(tapped);

    expect(isMarked(marks, centreIndex)).toBe(true);
  });

  it.prop(
    "a completed line has all five of its cells marked",
    { taps },
    ({ taps: tapped }) => {
      const marks = tapAll(tapped);

      for (const line of completedLines(marks)) {
        expect(line.every((index) => isMarked(marks, index))).toBe(true);
      }
    }
  );
});

describe("share links", () => {
  it.prop(
    "a card path parses back to the same deck and seed",
    { deck: Arbitrary.schema(DeckId), seed: Arbitrary.schema(Seed) },
    ({ deck, seed }) => {
      expect(parseCardPath(cardPath({ deck, seed }))).toStrictEqual(
        Option.some({ deck, seed })
      );
    }
  );

  it("paths that aren't cards don't parse", () => {
    expect(Option.isNone(parseCardPath("/"))).toBe(true);
    expect(Option.isNone(parseCardPath("/moon/abc123"))).toBe(true);
    expect(Option.isNone(parseCardPath("/city/NOPE!"))).toBe(true);
    expect(Option.isNone(parseCardPath("/city/abc123/extra"))).toBe(true);
  });

  it.prop("progress survives the hash", { taps }, ({ taps: tapped }) => {
    const marks = tapAll(tapped);

    expect(parseMarksHash(marksHash(marks))).toBe(marks);
  });

  it("a fresh card has no hash, and junk hashes read as fresh", () => {
    expect(marksHash(freshMarks)).toBe("");
    expect(parseMarksHash("#not a mark!")).toBe(freshMarks);
    expect(parseMarksHash("")).toBe(freshMarks);
  });
});
