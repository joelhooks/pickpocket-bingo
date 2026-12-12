import { cardSize, cellCount, centreIndex } from "./model.js";

/**
 * Marked cells as a number: cell i is marked when the i-th binary digit is 1.
 * The free centre is always marked. It's a number so it fits in a short URL hash.
 */
export type Marks = number;

const indices = Array.from({ length: cellCount }, (_, index) => index);

const steps = Array.from({ length: cardSize }, (_, step) => step);

const placeValue = (index: number) => 2 ** index;

const digitAt = (marks: Marks, index: number) =>
  Math.floor(marks / placeValue(index)) % 2;

const rows = steps.map((row) => steps.map((column) => row * cardSize + column));

const columns = steps.map((column) =>
  steps.map((row) => row * cardSize + column)
);

const diagonals = [
  steps.map((step) => step * cardSize + step),
  steps.map((step) => step * cardSize + (cardSize - 1 - step)),
];

export const lines: readonly (readonly number[])[] = [
  ...rows,
  ...columns,
  ...diagonals,
];

export const fullCard: Marks = placeValue(cellCount) - 1;

export const freshMarks: Marks = placeValue(centreIndex);

export const normalise = (marks: Marks): Marks => {
  const whole = Number.isFinite(marks) ? Math.trunc(Math.abs(marks)) : 0;
  const inRange = whole % placeValue(cellCount);

  return digitAt(inRange, centreIndex) === 1 ? inRange : inRange + freshMarks;
};

export const isMarked = (marks: Marks, index: number) =>
  index >= 0 && index < cellCount && digitAt(normalise(marks), index) === 1;

export const toggle = (marks: Marks, index: number): Marks => {
  const current = normalise(marks);

  if (index === centreIndex || index < 0 || index >= cellCount) {
    return current;
  }

  return isMarked(current, index)
    ? current - placeValue(index)
    : current + placeValue(index);
};

export const completedLines = (marks: Marks): readonly (readonly number[])[] =>
  lines.filter((line) => line.every((index) => isMarked(marks, index)));

export const markedCount = (marks: Marks) =>
  indices.filter((index) => isMarked(marks, index)).length;

export const isBlackout = (marks: Marks) => normalise(marks) === fullCard;

export const cellsInLines = (marks: Marks): ReadonlySet<number> =>
  new Set(completedLines(marks).flat());
