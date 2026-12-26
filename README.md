# Chaturbate Tip Bot

A WXT-powered browser extension for Chaturbate tipping automation. The bot runs
on broadcaster pages, watches chat commands, and exposes a modern React +
Tailwind floating control panel.

> **TipBot sends real tips with real tokens.** Start with small limits, and
> read [Before you use it](#before-you-use-it) first.

## Before you use it

By using TipBot you accept the following:

- **Use at your own risk.** TipBot is provided as is, with no guarantees. You
  are responsible for every tip it sends from your account. Tokens that have
  been tipped can't be got back.
- **The limits and the confirmation pop-up are safety aids, not guarantees.**
  A bug, a change to the website or something unexpected could make them fail,
  and TipBot could then tip more than you set. If that happens, the loss is
  yours. There is no refund or compensation from TipBot or its developers. Only
  use TipBot with an amount of tokens you can afford to lose, and keep an eye
  on your balance.
- TipBot is an independent tool. It is **not affiliated with or endorsed by
  Chaturbate**. Check that the site's rules allow you to use it.

## Install (no coding needed)

These steps are for Google Chrome on a computer. This is a preview release:
it spends real tokens, so read step 7 before you use it.

1. Go to this project's **Releases** page on GitHub and download
   **`TipBot-1.2.12.zip`** (or the newest `TipBot-…zip`) under **Assets**.
2. Unzip it. You get a **TipBot** folder with two things inside: **START
   HERE.html**, a step-by-step guide you can open in any browser, and the
   **TipBot extension** folder. Move the **TipBot** folder somewhere you
   won't delete it, such as your Documents folder. Chrome loads the extension
   from it every time it starts.
3. In Chrome, type `chrome://extensions` in the address bar and press Enter.
4. Turn on **Developer mode** with the switch in the top-right corner.
5. Click **Load unpacked**, open the **TipBot** folder, click once on the
   **TipBot extension** folder inside it (don't open it), and confirm.
6. Optional: click the puzzle-piece icon in Chrome's toolbar and pin
   **TipBot PM Preview** so its button is always visible. The button shows and
   hides the panel.
7. Open a broadcaster's page. The TipBot panel appears. **All limits start at
   0, which blocks every tip.** Set the limits you are willing to spend before
   anything will tip. `-1` means unlimited; avoid it unless you are sure.
   Limits count per page visit: reloading the page starts the count again.

**Install only one copy.** If two copies are turned on at once, both react to
the same message and every tip is sent twice.

**Updating:** download the new zip, replace the old **TipBot** folder with the
new one, then click the circular reload arrow on the TipBot card in
`chrome://extensions`. Don't load the new folder as a second copy.

**Removing:** click **Remove** on the TipBot card in `chrome://extensions`.

Chrome may show a notice about developer-mode extensions. That is expected for
extensions installed this way rather than from the Chrome Web Store.

## Stack

- **WXT** — extension framework and build/zip tooling.
- **React** — floating control panel UI.
- **Tailwind CSS** — isolated styling inside a shadow-root content-script UI.
- **Main-world content script** — the bot logic runs in the page context so it
  can use Chaturbate's same-origin tipping and purchase UI.

## Source Layout

- `wxt.config.ts` — WXT config, manifest metadata, React module, Tailwind Vite plugin.
- `src/entrypoints/background.ts` — toolbar click handler; toggles the panel.
- `src/entrypoints/chaturbate-page.content.js` — main-world bot logic and command handling.
- `src/entrypoints/chaturbate-ui.content.jsx` — React/Tailwind shadow-root UI entrypoint.
- `src/components/TipBotPanel.jsx` — panel component and UI-to-bot message bridge.
- `src/entrypoints/tipbot.css` — Tailwind import and panel CSS boundary.

## Install Dependencies

```sh
npm install
```

## Development

```sh
# Chrome/Chromium target
npm run dev

# Firefox target
npm run dev:firefox
```

WXT opens a browser with the extension installed. Visit a Chaturbate broadcaster
page; the panel appears automatically and the toolbar button toggles it.

## Build

```sh
npm run build
npm run build:firefox
npm run zip
npm run zip:firefox
```

Build output is written under `.output/`.

## Control Panel

The floating panel lets you change settings without chat commands:

- **Number tips** — bare numbers from the broadcaster tip that amount when enabled.
- **Max tip / Limit / Rate per min** — safety controls; `-1` means unlimited.
- **Random** — enables `tip random` and `repeat random` ranges.
- **Guess game** — three guesses against your private target number.
- **Regex** — tips based on regex matches in broadcaster messages.
- **Buying** — gated controls for one-click token package purchases.
- **Spending** — shows what your account has tipped today, over 14 days and in
  total, read from Chaturbate's token history (all tips, not just TipBot's;
  token purchases are left out). **Refresh** fetches only transactions since
  the last check. **Rebuild** discards the saved history and downloads it all
  again; use it if the figures look wrong. Neither button tips or spends. These
  figures are separate from **Limit per page**, which counts only TipBot's tips on the
  current page.

Settings persist in page `localStorage` and are owned by the main-world bot
entrypoint. The React panel sends settings over `window.postMessage`; the bot
sends live status back the same way.

## Guess Game

When **Guess game** is enabled, bare broadcaster numbers are guesses instead of
normal number-tip commands:

- Guess 1 and 2 — the bot replies with rotating hint variants, e.g. `⬆️`,
  `up`, `bigger`, `larger`, `lower`, `⬇️`, `down`, or `smaller`.
- Exact match — the bot tips twice the guessed amount immediately, then resets
  for another three guesses.
- Guess 3 — the bot tips the guessed amount when the guess is below or equal to
  your target number, then resets for another three guesses.
- Guess-game tips intentionally bypass **Max tip**, cumulative **Limit**, and
  **Rate per min**, and are not counted against those limits.

## Chat Commands

Broadcaster-only:

- `<number>` — tip that many tokens, unless Guess game is enabled.
- `tip random` — tip a random amount from the configured range.
- `token balance` — report available tokens after cumulative limit.
- `tip balance` — tip the full available balance; bypasses max-tip, rate-limited.
- `repeat <amount> <times> [delaySeconds]` — repeat a fixed tip.
- `repeat random <times> [delaySeconds]` — repeat fresh random draws.
- `ladder <n> [delaySeconds]` — tip `1, 2, 3, … n`.
- `stop repeat` — stop active repeat/ladder tipping.
- `buy <amount>` — buy an allowed token package when buying is enabled.
- `packages` — list currently buyable packages.

Anyone:

- `max tip <n>` — set per-tip cap; `-1` means unlimited.
- `limit <n>` — set cumulative cap; `-1` means unlimited.
- `rate <n>` — set tokens-per-minute cap; `-1` means unlimited.
- `update limits` — open the legacy in-page settings prompt.

## 1.2.12 PM preview

This version ports the previously distributed 1.2.9 compiled preview back into
the WXT/React sources. The original command descriptions above document the
upstream version; they do not all apply to this preview. The active listener
handles incoming broadcaster PMs only: standalone positive integers, `tip random`
and the first enabled matching regex rule. Public chat, repeat, ladder, and
buying commands are **not active** in this preview. The legacy functions remain
in the source for review but are not started.

The guess game works over PM. While it is on, a number PM is a guess rather
than a number tip. Turning the guess game on turns Number tips off, and turning
Number tips on turns the guess game off; turning the game off leaves Number
tips off until you switch them on. Guesses 1 and 2 get a hint reply in the PM
that names the guess, the direction and the guesses left, for example
"⬆️ 30 is too low, go higher · 2 guesses left". An exact guess tips double
and clears the number, so it can't win again; type a new number to play again.
A third guess at or below the target tips the guessed amount. After a third
guess the broadcaster always gets a closing PM, for example "⬇️ 80 is too high ·
No tip this time · Guess another number to play again". Either way a new
game starts. Unlike the upstream version, guess-game tips stay within Max tip,
Limit and Rate per minute, count towards the Tipped total, and ask for
confirmation when it is on.
The guess count resets on reload.

Settings are stored in Chrome extension storage and validated before use.
Confirmation resets to on at each reload; limits default to zero and the
migration treats legacy unlimited values conservatively. The cumulative and
rolling-minute spending counters are still per page/session; they are not
global or a durable spending ledger. Do not treat them as hard account-wide
limits. The page/extension message bridge is not an authentication boundary.

Run `npm test` for offline storage tests and `npm run build` to compile.
PM tipping has been used on the live site. No token purchases were made.
