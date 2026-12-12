import { describe, expect, it } from "@effect/vitest";
import { Effect, Hash } from "effect";

import { deal } from "../src/card.js";
import { catalog, places } from "../src/catalog.js";
import { Seed } from "../src/model.js";

describe("published links", () => {
  it("preserves the version 2 pool and its destination assignments", () => {
    const themes = Object.entries(places).map(([id, place]) => [
      id,
      place.themes,
    ]);
    expect(Hash.string(JSON.stringify([catalog, themes]))).toBe(-329_095_854);
  });

  it("deals the published Houston edition in the original order", () => {
    const { cells } = Effect.runSync(deal("houston", Seed.make("2kv0c1tc")));
    expect(cells.map(({ text }) => text)).toStrictEqual([
      "Exhibition tote",
      "Memory card case",
      "Game ticket",
      "Space Center bag",
      "Wide brim sun hat",
      "Astros cap",
      "Mission Control tour badge",
      "Passport stamp album",
      "Houston marathon shirt",
      "Tagged freeway pillar",
      "Mirrored sunglasses",
      "Local craft package",
      "Free",
      "Big belt buckle",
      "Discarded suitcase",
      "Power bank",
      "Cowboy boots",
      "Stencils on a stair",
      "White cowboy hat",
      "Galveston cruise tag",
      "Houston Zoo map",
      "Shop loyalty card",
      "Tipped stadium bin",
      "Apollo mission pin",
      "Screen printed cap",
    ]);
  });

  it("a published link still deals the card it dealt when it was shared", () => {
    const { cells } = Effect.runSync(deal("city", Seed.make("k3x9qp")));

    expect(cells.map(({ id }) => id)).toStrictEqual([
      "church-candle",
      "jaywalk",
      "gallery-bench",
      "waiter-bribe",
      "face-sticker",
      "sinking-bridge",
      "beer-mat",
      "expired-ticket",
      "souvenir-spoon",
      "bookshop-shelf",
      "tour-guide-umbrella",
      "museum-map",
      "free-lost",
      "key-card",
      "street-art",
      "old-cafe-menu",
      "monument-step",
      "cheese-smuggle",
      "mime-box",
      "phone-box",
      "foreign-paper",
      "cathedral-shades",
      "pigeon-sign",
      "guard-smile",
      "fake-local",
    ]);
  });
});
