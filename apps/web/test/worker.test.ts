import { describe, expect, it } from "@effect/vitest";
import { catalog, deckIds } from "@pickpocket-bingo/game/catalog";
import { decks } from "@pickpocket-bingo/game/decks";
import { Effect, Schema } from "effect";

import shell from "../index.html?raw";
import symbols from "../public/symbols.svg?raw";
import { editionPath, site } from "../src/metadata.js";
import { Suggestions } from "../src/model.js";
import { symbolFor } from "../src/symbols.js";
import { disclaimer } from "../src/view.js";
import worker from "../src/worker.js";

const bindings = {
  ASSETS: {
    fetch: (request: Request) =>
      Promise.resolve(
        new URL(request.url).pathname === "/index.html"
          ? new Response(shell)
          : new Response(null, { status: 404 })
      ),
  },
  CATALOG: {
    prepare: (sql: string) => ({
      bind: (...tags: readonly string[]) => ({
        all: () => {
          expect(sql.match(/\?/gu)).toHaveLength(tags.length);
          const results = catalog
            .filter(({ tag }) => tags.includes(tag))
            .map(({ text }) => ({ label: text }));
          return Promise.resolve({ results });
        },
      }),
    }),
  },
};
const request = (path: string, method = "GET") =>
  Effect.promise(() =>
    worker.fetch(new Request(new URL(path, site), { method }), bindings)
  );
const body = (response: Response) => Effect.promise(() => response.text());

describe("public site", () => {
  it("ships an icon for every catalog entry and custom label fallback", () => {
    const names = new Set([
      symbolFor("Custom"),
      ...catalog.map(({ text }) => symbolFor(text)),
    ]);
    for (const name of names) {
      expect(symbols).toContain(`<symbol id="${name}"`);
    }
  });

  it.effect(
    "renders the game and destination links before JavaScript runs",
    () =>
      Effect.gen(function* landing() {
        const result = yield* request("/paris?campaign=shared");
        const html = yield* body(result);
        expect(result.status).toBe(200);
        expect(result.headers.get("Cache-Control")).toContain("no-transform");
        expect(html).toContain(
          "<title>Paris Travel Bingo Card Generator | Pickpocket Bingo</title>"
        );
        expect(html).toContain(`<link rel="canonical" href="${site}/paris">`);
        expect(html).toContain(
          'content="index,follow,max-image-preview:large"'
        );
        expect(html).toContain('type="application/ld+json"');
        expect(html).toContain('id="state"');
        expect(html).toContain(disclaimer);
        expect(html).toContain('aria-label="Reset marks"');
        for (const match of html.matchAll(
          /href="\/symbols\.svg#(?<name>[^"]+)"/gu
        )) {
          expect(symbols).toContain(`<symbol id="${match.groups?.name}"`);
        }
        expect(html.match(/aria-pressed=/gu)).toHaveLength(25);
        expect(html.match(/<a href=/gu)).toHaveLength(deckIds.length);
        expect(html).not.toContain("<!-- head:");
        expect(html).not.toContain("campaign=shared");
      })
  );

  it.effect(
    "makes a seeded page repeatable, shareable and excluded from search",
    () =>
      Effect.gen(function* seeded() {
        const path = "/houston/2kv0c1tc";
        const response = yield* request(path);
        const html = yield* body(response);
        expect(response.headers.get("X-Robots-Tag")).toBe("noindex, follow");
        expect(html).toBe(yield* body(yield* request(path)));
        expect(html).toContain("Maybe don’t do that here.");
        expect(html).toContain("Houston, Texas. People may be armed.");
        expect(html).toContain("Tagged freeway pillar");
        expect(html).toContain(
          `property="og:image" content="${site}/og${path}.png"`
        );
        expect(html).toContain("pickpocketbingo.com/houston/2kv0c1tc");
        expect(html).not.toContain('type="application/ld+json"');
      })
  );

  it.effect(
    "lists each indexable edition once, using the homepage for World Tour",
    () =>
      Effect.gen(function* index() {
        const robots = yield* body(yield* request("/robots.txt"));
        const xml = yield* body(yield* request("/sitemap.xml"));
        expect(robots).toContain(`Sitemap: ${site}/sitemap.xml`);
        expect(xml.match(/<loc>/gu)).toHaveLength(deckIds.length);
        for (const id of deckIds) {
          expect(xml).toContain(`<loc>${site}${editionPath(id)}</loc>`);
        }
        expect(xml).not.toContain("/anywhere");
      })
  );

  it.effect("preserves the card and query on permanent redirects", () =>
    Effect.gen(function* aliases() {
      for (const [from, to] of [
        [
          "https://www.pickpocketbingo.com/paris/2j7gxhw9?x=1",
          "/paris/2j7gxhw9?x=1",
        ],
        ["http://pickpocketbingo.com/paris", "/paris"],
        ["/anywhere/", "/"],
        ["/rome/", "/rome"],
        ["/paris/2j7gxhw9/", "/paris/2j7gxhw9"],
      ] as const) {
        const response = yield* request(from);
        expect(response.status).toBe(308);
        expect(response.headers.get("Location")).toBe(site + to);
      }
    })
  );

  it.effect(
    "gives unknown pages a real 404 and supports GET and HEAD only",
    () =>
      Effect.gen(function* errors() {
        for (const path of [
          "/invalid",
          "/houston/no",
          "/paris/1234/extra",
          "/api/catalog/no",
          "/og/wrong.png",
        ]) {
          expect((yield* request(path)).status).toBe(404);
        }
        const head = yield* request("/paris", "HEAD");
        expect(head.status).toBe(200);
        expect(head.body).toBeNull();
        expect((yield* request("/", "POST")).status).toBe(405);
      })
  );

  it.effect("looks up only the labels eligible for a given place", () =>
    Effect.gen(function* catalogLookup() {
      const response = yield* request("/api/catalog/houston");
      expect(response.headers.get("X-Robots-Tag")).toBe("noindex");
      const choices = yield* Schema.decodeEffect(
        Schema.fromJsonString(Suggestions)
      )(yield* body(response));
      expect(choices).toStrictEqual(decks.houston.squares.map((s) => s.text));
      expect(choices).not.toContain("Louvre tote bag");
    })
  );

  it.effect("renders PNG social images from the actual seed", () =>
    Effect.gen(function* image() {
      const fetchPng = Effect.fn("test.png")(function* fetchPng(seed: string) {
        const response = yield* request(`/og/houston/${seed}.png`);
        expect(response.headers.get("Content-Type")).toBe("image/png");
        const bytes = yield* Effect.promise(() => response.arrayBuffer());
        const view = new DataView(bytes);
        expect(view.getUint32(0)).toBe(0x89_50_4e_47);
        expect(view.getUint32(16)).toBe(1200);
        expect(view.getUint32(20)).toBe(630);
        return new Uint8Array(bytes);
      });
      const one = yield* fetchPng("2kv0c1tc");
      const other = yield* fetchPng("2j7gxhw9");
      expect(
        one.length === other.length && one.every((v, i) => v === other[i])
      ).toBe(false);
    })
  );
});
