import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";

import { deal } from "../src/card.js";
import { Seed } from "../src/model.js";

describe("published links", () => {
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
