# Pickpocket Bingo

## What it is

A bingo card generator for tourists. In Joel's words: "the card is filled with things that they need to pickpocket, steal, vandalize, and otherwise do petty crime while on vacation."

It's parody. Joel: "this is parody too, by the way, so make sure that we put a disclaimer at the bottom that this is just parody and we're not trying to actually do this."

## Who it's for

A group of friends on a trip who want a laugh. Joel: "if we're gathering a group of friends on a trip or whatever, we can go out and cause some mayhem." The crew all play the same card, so a card has to be shareable by link and print cleanly.

## What good looks like

- **Funny first.** A square earns its place by making someone laugh out loud on a train. Specific beats generic.
- **The marks are random tourists, never your own crew.** Joel: "we don't want our own crew to be the marks. this is random tourists." Locals only get the small vandalism stuff.
- **Places matter.** Cards can be dealt for a destination: European tourist cities, and American places where pickpocketing is a spectacularly bad idea, with a "maybe don't do that here" warning. Joel: "if you're in, say, houston, you probably don't want to be a pickpocket."
- **Shareable cards.** A link always deals the same card, so one person can deal a card and send it to the whole crew.
- **It looks criminal.** Joel asked for "a really criminal-looking design" and a proper social card from day one.
- **Phone first, printable second.** It gets played on a phone in a queue and printed for the pub.

## Not goals

- Real instructions for committing crimes. Squares are dares and jokes, never how-tos.
- Accounts, scores or leaderboards that would make it a record of anything.
- Targeting anyone the player knows.

## How it's built

It's a rat-stack app ("pocket bingo will, of course, be a rat stack app"): Effect for the hard parts, Alchemy for infrastructure, and the commit fence that refuses broken work. The code is public on GitHub, so nothing private goes in this repo.

## Deploy posture

It's a static joke game with no user data or money. A change ships when its checks pass, and gets looked at on a phone after it's live. Joel's T3 thread owns deploys.
