import { Record } from "effect";

import snapshot from "../data/v2.json" with { type: "json" };

// These ordered lists are a published deal version. IDs and the eligible pool
// for an old seed must stay frozen even as later editions add more entries.
export const { places, topics } = snapshot;
export const deckIds = Record.keys(places);
export const topicIds = Record.keys(topics);

export type PlaceId = (typeof deckIds)[number];
export type Pool = "local" | "scene" | "theme" | "gear" | "street";
export interface Entry {
  readonly id: string;
  readonly text: string;
  readonly pool: Pool;
  readonly tag: string;
}

const topicPool = (kind: string): Pool => {
  if (kind === "gear" || kind === "street" || kind === "theme") {
    return kind;
  }
  throw new TypeError(`Unknown catalog group: ${kind}`);
};

const local = Record.map(places, (place, slug): readonly Entry[] => {
  const original = "original" in place ? place.original : undefined;
  return [...place.items, ...place.street].map((text, index) => ({
    id: original?.ids[index] ?? `place-${slug}-${index}`,
    text,
    tag: `place:${slug}`,
    pool: index < place.items.length ? "local" : "scene",
  }));
});

const common = topicIds.flatMap((tag) => {
  const { items, kind } = topics[tag];
  return items.map((text, index): Entry => ({
    id: `topic-${tag}-${index}`,
    text,
    pool: topicPool(kind),
    tag,
  }));
});

export const catalog = [...deckIds.flatMap((key) => local[key]), ...common];

export const entriesFor = (id: PlaceId) => [
  ...local[id],
  ...common.filter(
    (entry) => entry.pool !== "theme" || places[id].themes.includes(entry.tag)
  ),
];
