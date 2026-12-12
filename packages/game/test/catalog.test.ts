import { describe, expect, it } from "@effect/vitest";
import { Effect, Schema } from "effect";

import { freshMarks, fullCard } from "../src/bingo.js";
import { deal, newSeed } from "../src/card.js";
import { catalog, deckIds, places, topicIds } from "../src/catalog.js";
import { centreIndex, Seed } from "../src/model.js";
import {
  cardFragment,
  Changes,
  changesFrom,
  noChanges,
  parseFragment,
  visibleLabels,
} from "../src/share.js";

describe("city editions", () => {
  it("keeps entries unique, tagged, and short enough for the printed card", () => {
    expect(deckIds.filter((id) => places[id].region !== "Travel")).toHaveLength(
      60
    );
    expect(catalog).toHaveLength(2624);
    expect(new Set(catalog.map(({ id }) => id)).size).toBe(catalog.length);
    expect(new Set(catalog.map(({ text }) => text.toLowerCase())).size).toBe(
      catalog.length
    );
    expect(
      catalog.filter(
        ({ text }) => text.trim() !== text || !text || text.length > 28
      )
    ).toStrictEqual([]);
    for (const place of Object.values(places)) {
      expect(
        place.themes.every((tag) => topicIds.some((topic) => topic === tag))
      ).toBe(true);
    }
  });
  it.effect(
    "deals twelve place-specific details, ten other items, two street scenes and a free space",
    () =>
      Effect.gen(function* checkMix() {
        const seed = yield* newSeed;
        expect(seed).toMatch(/^2.{7}$/u);
        for (const deck of deckIds) {
          const { cells } = yield* deal(deck, seed);
          const count = (pool: string) =>
            cells.filter((cell) => cell.pool === pool).length;
          expect([
            count("local"),
            count("scene"),
            count("theme"),
            count("gear"),
            count("street"),
          ]).toStrictEqual([10, 2, 4, 6, 2]);
          expect(new Set(cells.map(({ text }) => text)).size).toBe(25);
          expect(
            cells.filter(({ tag }) => tag === `place:${deck}`)
          ).toHaveLength(12);
          expect(
            cells
              .filter((s) => s.pool === "theme")
              .every((s) => places[deck].themes.includes(s.tag ?? ""))
          ).toBe(true);
        }
      })
  );
});

describe("editing a shared card", () => {
  it.effect(
    "reproduces every edited label while starting the recipient with no marks",
    () =>
      Effect.gen(function* shareEdited() {
        const card = yield* deal("houston", Seed.make("2j7gxhw9"));
        const labels = card.cells.map((s, i) =>
          i === centreIndex ? s.text : `東京 / São Paulo #${i} & ☀`
        );
        const changes = changesFrom(card, "  Montréal ’26  ", labels);
        const saved = parseFragment(cardFragment(changes, fullCard));
        expect(saved).toStrictEqual({
          changes,
          marks: fullCard,
          invalid: false,
        });
        expect(changes.name).toBe("Montréal ’26");
        const shared = parseFragment(cardFragment(changes));
        expect(shared.marks).toBe(freshMarks);
        expect(visibleLabels(card, shared.changes)).toStrictEqual(labels);
        expect(cardFragment(noChanges)).toBe("");
      })
  );
  it("rejects edits to the centre, duplicates, long fields, and malformed fragments", () => {
    for (const edits of [
      [[12, "free"]],
      [[25, "too far"]],
      [
        [1, "a"],
        [1, "b"],
      ],
      [[3, "X".repeat(37)]],
      [[9, "\n"]],
    ]) {
      expect(Schema.is(Changes)({ name: "", edits })).toBe(false);
    }
    for (const hash of [
      "#v1.!!",
      "#v1.e30",
      `#v1.${"a".repeat(8500)}`,
      "#v1.bad.data.more",
    ]) {
      expect(parseFragment(hash)).toStrictEqual({
        changes: noChanges,
        marks: freshMarks,
        invalid: true,
      });
    }
  });
});
