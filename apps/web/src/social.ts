import { Resvg } from "@cf-wasm/resvg";
import { decks } from "@pickpocket-bingo/game/decks";
import { centreIndex } from "@pickpocket-bingo/game/model";
import type { CardValue } from "@pickpocket-bingo/game/model";
import { Effect } from "effect";

import fontUrl from "./art/BarlowCondensed-Bold.ttf?inline";
import press from "./art/press.png?inline";
import { escapeText } from "./metadata.js";

const face = Uint8Array.from(
  atob(fontUrl.slice(fontUrl.indexOf(",") + 1)),
  (char) => char.codePointAt(0) ?? 0
);

const linesFor = (text: string) => {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = `${line} ${word}`.trim();
    if (line && next.length > 12) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  return [...lines, line];
};

const cellText = (text: string, index: number) => {
  if (index === centreIndex) {
    return "";
  }
  const lines = linesFor(text);
  const x = 726 + (index % 5) * 92;
  const y = 314 + (Math.floor(index / 5) - 2) * 82;
  const size = Math.min(16, 162 / Math.max(...lines.map((s) => s.length)));
  return lines
    .map(
      (line, i) =>
        `<text x="${x}" y="${y + 46 + (i - (lines.length - 1) / 2) * 17}" font-size="${size}" text-anchor="middle">${escapeText(line)}</text>`
    )
    .join("");
};

const poster = ({ deck, cells, seed }: CardValue) => {
  const title = decks[deck].name.toUpperCase();
  const size = Math.min(47, 675 / title.length);
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1200" height="630" viewBox="0 0 1200 630">
 <image width="1200" height="630" xlink:href="${press}"/>
 <g font-family="Barlow Condensed" font-weight="700" fill="#191a17">
 <text x="680" y="96" font-size="${size}">${escapeText(title)}</text>
 <text x="1139" y="93" text-anchor="end" font-size="22" letter-spacing="1">#${seed.toUpperCase()}</text>
 ${cells.map((cell, index) => cellText(cell.text, index)).join("")}
 </g></svg>`;
};

// The renderer and its raster buffer live in the Wasm heap. Free both even
// when a preview request fails, as one isolate serves many social crawlers.
export const renderPoster = Effect.fn("preview.render")(function* renderPoster(
  card: CardValue
) {
  const svg = yield* Effect.acquireRelease(
    Effect.tryPromise(() =>
      Resvg.async(poster(card), {
        font: { fontBuffers: [face], defaultFontFamily: "Barlow Condensed" },
      })
    ),
    (value) =>
      Effect.sync(() => {
        value.free();
      })
  );
  const image = yield* Effect.acquireRelease(
    Effect.try(() => svg.render()),
    (value) =>
      Effect.sync(() => {
        value.free();
      })
  );
  return yield* Effect.try(() => new Uint8Array(image.asPng()));
}, Effect.scoped);
