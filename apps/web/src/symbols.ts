import type { Html } from "effect/ui/html";

import type { BingoMessageValue } from "./model.js";

export type BingoHtml = Html.H<BingoMessageValue>;

export const icon = (h: BingoHtml, name: string) =>
  h.svg
    .class("icon")
    .attr("viewBox", "0 0 24 24")
    .attr("aria-hidden", "true")
    .children(h.use.attr("href", `/symbols.svg#${name}`));

// These are visual cues. The printed label remains the accessible name.
const symbols: readonly (readonly [RegExp, string])[] = [
  [
    /graffiti|tagged|spray|stencil|scrawl|pen marks|marker on|ink on/iu,
    "spray-can",
  ],
  [/bin\b|trash|dumped|rubbish|litter/iu, "trash-2"],
  [
    /broken|crack|dent|crush|chipped|bent|snap|ripped|smashed|damage|overturned|fallen|scratched|torn/iu,
    "triangle-alert",
  ],
  [/wallet|purse|money belt|pouch|billfold/iu, "wallet"],
  [/coins?|money clip|token|change/iu, "coins"],
  [/cash|banknote|currency/iu, "banknote"],
  [
    /pass(?:port)?\b|badge|lanyard|visitor|credential|wristband|license/iu,
    "id-card",
  ],
  [/postcard|greeting card/iu, "mail"],
  [/card\b|metrocard/iu, "credit-card"],
  [/ticket|voucher|receipt|stub/iu, "ticket"],
  [/key|lock\b/iu, "key-round"],
  [/tag\b|label\b|sticker|patch/iu, "tag"],
  [/magnet/iu, "magnet"],
  [/pin\b|brooch|medal|crest|ribbon|pennant/iu, "medal"],
  [
    /jersey|shirt|hoodie|sweater|vest|clothing|shorts|jacket|apron|poncho|coat|t-shirt|dress|trousers|fleece/iu,
    "shirt",
  ],
  [/glasses|eyewear|shades|goggles/iu, "glasses"],
  [/hat\b|cap\b|visor|beanie|beret|bandana|scarf/iu, "hat-glasses"],
  [/shoe|socks|sandals|boot|flip-flop|slipper|espadrille/iu, "footprints"],
  [
    /gem|jewel|necklace|pendant|gold|silver|pearl|anklet|bracelet|charm|earring|ring\b/iu,
    "gem",
  ],
  [/watch\b/iu, "watch"],
  [/camera|film|tripod|selfie|lens|gopro/iu, "camera"],
  [/headphone|earbud|headset|earplug/iu, "headphones"],
  [/phone|tablet|e-reader/iu, "smartphone"],
  [
    /battery|power bank|cable|charger|charging|plug|adapter/iu,
    "battery-charging",
  ],
  [/backpack|daypack|rucksack/iu, "backpack"],
  [
    /suitcase|carry-on|luggage|duffel|cabin bag|weekend bag|baggage/iu,
    "luggage",
  ],
  [/tote|bag|satchel|shopper|basket/iu, "shopping-bag"],
  [/map\b|route|atlas/iu, "map"],
  [
    /poster|photo|portrait|print|calendar|artwork|caricature|picture/iu,
    "image",
  ],
  [
    /book|journal|brochure|guide|program|catalog|leaflet|magazine|flyer|paper/iu,
    "book-open",
  ],
  [/umbrella|parasol/iu, "umbrella"],
  [
    /wine|liqueur|champagne|spirits|bottle|vodka|rum|whisk|tequila|mezcal/iu,
    "bottle-wine",
  ],
  [/beer|stein|brewery|pint|lager|pub/iu, "beer"],
  [/cup|coffee|tea\b|mug|espresso|cafe|café/iu, "coffee"],
  [/candy|sweet|chocolate|wafer|macaron|toffee/iu, "candy"],
  [
    /food|cake|pastry|pie|spoon|plate|bowl|burger|sandwich|pizza|bread|snack|bun\b|cream|churro|tart/iu,
    "utensils",
  ],
  [/sail|cruise|ferry|boat|ship|gondola/iu, "ship"],
  [/bike|bicycle|cycling/iu, "bike"],
  [/tram|train|rail|metro|transit/iu, "tram-front"],
  [/flag|banner/iu, "flag"],
  [/beach|surf|swim|water|towel|diving|dive|pool|snorkel|bath/iu, "waves"],
  [/snow|ski|ice /iu, "snowflake"],
  [
    /guitar|music|record|gig|concert|vinyl|band\b|opera|piano|album/iu,
    "music-2",
  ],
  [
    /ball\b|soccer|tennis|sports|team|tournament|hockey|baseball/iu,
    "volleyball",
  ],
  [/flower|rose|blossom|plant|orchid|tulip/iu, "flower-2"],
  [/globe|flight|airline|airport|plane/iu, "globe"],
  [
    /museum|bust|monument|pyramid|statue|temple|tower|statue|castle/iu,
    "landmark",
  ],
  [/plush|toy|souvenir|gift|ornament/iu, "gift"],
  [/hiking|mountain|trail/iu, "mountain"],
  [/box|tin\b|model|pack|jar|kit\b/iu, "package"],
];

export const symbolFor = (label: string) =>
  symbols.find(([pattern]) => pattern.test(label))?.[1] ?? "eye";
