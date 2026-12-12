import { freshMarks } from "@pickpocket-bingo/game/bingo";
import { deal, newSeed } from "@pickpocket-bingo/game/card";
import { places, topicIds, topics } from "@pickpocket-bingo/game/catalog";
import { defaultDeck } from "@pickpocket-bingo/game/decks";
import { DeckId, Seed } from "@pickpocket-bingo/game/model";
import type { CardValue, DeckIdValue } from "@pickpocket-bingo/game/model";
import { cardPath, parseCardPath } from "@pickpocket-bingo/game/share";
import { Effect, Option, Schema } from "effect";
import { HtmlServer } from "effect/ui/html";

import { Bingo } from "./app.js";
import { editionPath, llms, metadata, site, sitemap } from "./metadata.js";
import { Suggestions } from "./model.js";

interface Bindings {
  readonly ASSETS: { readonly fetch: (request: Request) => Promise<Response> };
  readonly CATALOG: {
    readonly prepare: (sql: string) => {
      readonly bind: (...args: readonly string[]) => {
        readonly all: () => Promise<{ readonly results: readonly unknown[] }>;
      };
    };
  };
}

const supported = Schema.is(DeckId);
const commonTags = topicIds.filter((tag) => topics[tag].kind !== "theme");
const cached = "public, max-age=3600, stale-while-revalidate=86400";
const missing = () =>
  new Response(
    "Page not found. Return to pickpocketbingo.com to make a card.",
    { status: 404, headers: { "X-Robots-Tag": "noindex" } }
  );
const unavailable = () =>
  new Response("Temporarily unavailable", {
    status: 503,
    headers: { "Cache-Control": "no-store", "Retry-After": "30" },
  });

// No search string or user-entered label leaves the browser.
const suggestions = Effect.fn("catalog.suggestions")(function* suggestions(
  deck: DeckIdValue,
  env: Bindings
) {
  const tags = [`place:${deck}`, ...places[deck].themes, ...commonTags];
  const query = `SELECT label FROM squares WHERE version = 2 AND tag IN (${tags.map(() => "?").join(",")}) ORDER BY label COLLATE NOCASE`;
  const { results } = yield* Effect.tryPromise(() =>
    env.CATALOG.prepare(query)
      .bind(...tags)
      .all()
  ).pipe(Effect.timeout("2 seconds"));
  const rows = yield* Schema.decodeUnknownEffect(
    Schema.Array(Schema.Struct({ label: Schema.String }))
  )(results);
  const labels = yield* Schema.decodeEffect(Suggestions)(
    rows.map((row) => row.label)
  );
  return Response.json(labels, {
    headers: { "Cache-Control": cached, "X-Robots-Tag": "noindex" },
  });
}, Effect.orElseSucceed(unavailable));

const image = Effect.fn("card.image")(function* image(path: string) {
  const route = path.slice("/og".length, -".png".length);
  const link = parseCardPath(route);
  const location = route.slice(1);
  const args =
    Option.isSome(link) && cardPath(link.value) === route
      ? link.value
      : undefined;
  if (args === undefined && !supported(location)) {
    return missing();
  }
  const deck = args?.deck ?? (supported(location) ? location : defaultDeck);
  const card = yield* deal(deck, args?.seed ?? Seed.make("296xg205"));
  const { renderPoster } = yield* Effect.tryPromise(
    () => import("./social.js")
  );
  const png = yield* renderPoster(card);
  return new Response(png, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=86400, s-maxage=604800",
      "X-Content-Type-Options": "nosniff",
    },
  });
}, Effect.orElseSucceed(unavailable));

const page = Effect.fn("card.page")(function* page(
  card: CardValue,
  shared: boolean,
  origin: string,
  env: Bindings
) {
  const shell = yield* Effect.tryPromise(() =>
    env.ASSETS.fetch(new Request(new URL("/index.html", origin)))
  );
  if (!shell.ok) {
    return unavailable();
  }
  const template = yield* Effect.tryPromise(() => shell.text());
  const { html, state } = yield* HtmlServer.renderToHtml(
    Bingo,
    { card, origin, marks: freshMarks },
    { budget: 0 }
  );
  const body = template
    .replace(/<!-- head:start -->.*?<!-- head:end -->/su, () =>
      metadata(card, shared)
    )
    .replace(
      '<div id="app"></div>',
      () =>
        `<div id="app" data-seed="${card.seed}">${html}</div><script type="application/json" id="state">${HtmlServer.serializeState(state)}</script>`
    );
  return new Response(body, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy":
        "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; object-src 'none'",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
      // Preserve the rendered markup and keep proxy-injected analytics
      // scripts out of a page that can contain edits in its URL fragment.
      "Cache-Control": shared
        ? "public, no-transform, max-age=300, s-maxage=3600"
        : "public, no-transform, no-cache",
      ...(shared ? { "X-Robots-Tag": "noindex, follow" } : {}),
    },
  });
}, Effect.orElseSucceed(unavailable));

const textResponse = (body: string, type = "text/plain") =>
  new Response(body, {
    headers: {
      "Content-Type": `${type}; charset=utf-8`,
      "Cache-Control": cached,
    },
  });

const cardRoute = Effect.fn("site.card")(function* cardRoute(
  url: URL,
  env: Bindings
) {
  const { origin, pathname: path } = url;
  const link = parseCardPath(path);
  if (Option.isSome(link)) {
    const canonical = cardPath(link.value);
    if (canonical !== path) {
      return Response.redirect(`${origin}${canonical}${url.search}`, 308);
    }
    const { deck, seed } = link.value;
    return yield* page(yield* deal(deck, seed), true, origin, env);
  }
  const id = path === "/" ? defaultDeck : path.slice(1).replace(/\/$/u, "");
  if (!supported(id)) {
    return missing();
  }
  if (editionPath(id) !== path) {
    return Response.redirect(`${origin}${editionPath(id)}${url.search}`, 308);
  }
  return yield* page(yield* deal(id, yield* newSeed), false, origin, env);
});

const routeRequest = Effect.fn("site.route")(function* routeRequest(
  request: Request,
  env: Bindings
): Effect.fn.Return<Response> {
  const url = new URL(request.url);
  const { origin, pathname: path } = url;
  if (
    url.hostname === "www.pickpocketbingo.com" ||
    url.hostname.endsWith(".workers.dev") ||
    (url.protocol === "http:" && url.hostname === "pickpocketbingo.com")
  ) {
    return Response.redirect(`${site}${path}${url.search}`, 308);
  }
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  if (path === "/sitemap.xml") {
    return textResponse(sitemap, "application/xml");
  }
  if (path === "/robots.txt") {
    return textResponse(
      `User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${site}/sitemap.xml\n`
    );
  }
  if (path === "/llms.txt") {
    return textResponse(llms);
  }
  if (path.startsWith("/api/catalog/")) {
    const id = path.slice("/api/catalog/".length);
    return supported(id) ? yield* suggestions(id, env) : missing();
  }
  if (path.startsWith("/og/") && path.endsWith(".png")) {
    return yield* image(path);
  }
  if (path === "/index.html" || path === "/anywhere" || path === "/anywhere/") {
    return Response.redirect(`${origin}/${url.search}`, 308);
  }
  if (path.includes(".")) {
    return yield* Effect.tryPromise(() => env.ASSETS.fetch(request)).pipe(
      Effect.orElseSucceed(unavailable)
    );
  }
  return yield* cardRoute(url, env);
});

export default {
  fetch: (request: Request, env: Bindings) =>
    Effect.runPromise(
      routeRequest(request, env).pipe(
        Effect.map((response) =>
          request.method === "HEAD" ? new Response(null, response) : response
        )
      )
    ),
};
