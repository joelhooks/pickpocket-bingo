import { deckIds } from "@pickpocket-bingo/game/catalog";
import { decks, defaultDeck } from "@pickpocket-bingo/game/decks";
import type { CardValue, DeckIdValue } from "@pickpocket-bingo/game/model";
import { cardPath } from "@pickpocket-bingo/game/share";

export const site = "https://pickpocketbingo.com";
export const editionPath = (deck: DeckIdValue) =>
  deck === defaultDeck ? "/" : `/${deck}`;

export const escapeText = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const pageDetails = (card: CardValue, shared: boolean) => {
  const { deck, seed, cells } = card;
  const { name, squares } = decks[deck];
  if (shared) {
    const preview = cells
      .slice(0, 3)
      .map(({ text }) => text)
      .join(" · ");
    return {
      title: `${name} · Card ${seed.toUpperCase()} | Pickpocket Bingo`,
      description: `${preview}. Play the same ${name} bingo card with your own marks. Five in a row wins.`,
      image: `${site}/og${cardPath(card)}.png`,
    };
  }
  if (deck === defaultDeck) {
    return {
      title: "Pickpocket Bingo – Free Travel Bingo Card Generator",
      description:
        "Make a free 5×5 travel bingo card for your next trip. Choose a city, customize the squares, then share one link with friends or print your cards.",
      image: `${site}/og.png`,
    };
  }
  const examples = squares
    .slice(0, 2)
    .map(({ text }) => `“${text}”`)
    .join(" and ");
  return {
    title: `${name} Travel Bingo Card Generator | Pickpocket Bingo`,
    description: `Make a free ${name} bingo card with squares like ${examples}. Add your own, share a link or print a copy.`,
    image: `${site}/og/${deck}.png`,
  };
};

export const metadata = (card: CardValue, shared: boolean) => {
  const { deck, seed } = card;
  const { name } = decks[deck];
  const root = deck === defaultDeck;
  const { title, description, image } = pageDetails(card, shared);
  const url = site + (shared ? cardPath(card) : editionPath(deck));
  const alt = `Pickpocket Bingo · ${name}${shared ? ` · Card ${seed.toUpperCase()}` : ""}`;
  const tags = [
    ["og:type", "website"],
    ["og:site_name", "Pickpocket Bingo"],
    ["og:title", title],
    ["og:description", description],
    ["og:url", url],
    ["og:image", image],
    ["og:image:type", "image/png"],
    ["og:image:width", "1200"],
    ["og:image:height", "630"],
    ["og:image:alt", alt],
    ["twitter:card", "summary_large_image"],
    ["twitter:title", title],
    ["twitter:description", description],
    ["twitter:image", image],
    ["twitter:image:alt", alt],
  ] as const;
  const json = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: root ? "Pickpocket Bingo" : `${name} Travel Bingo`,
    url,
    description,
    applicationCategory: "GameApplication",
    operatingSystem: "Any",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    inLanguage: "en",
    image,
  }).replaceAll("<", "\\u003c");
  return `<title>${escapeText(title)}</title>
   <meta name="description" content="${escapeText(description)}">
   <link rel="canonical" href="${url}">
   <meta name="robots" content="${shared ? "noindex,follow" : "index,follow,max-image-preview:large"}">
   ${tags.map(([key, value]) => `<meta ${key.startsWith("og:") ? "property" : "name"}="${key}" content="${escapeText(value)}">`).join("\n")}
   ${shared ? "" : `<script type="application/ld+json">${json}</script>`}`;
};

export const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${deckIds.map((id) => `<url><loc>${site}${editionPath(id)}</loc></url>`).join("\n")}
</urlset>`;
export const llms = `# Pickpocket Bingo

> Free, printable 5×5 travel bingo cards. Pick a destination, edit the labels, and share one board with independent marks. This is a parody game of observation. Never take anyone’s belongings or damage property.

## Destinations

${deckIds.map((id) => `- [${decks[id].name}](${site}${editionPath(id)}): ${decks[id].tagline}`).join("\n")}`;
