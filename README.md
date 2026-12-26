# Chaturbate Tip Bot

A Chrome extension that tips a broadcaster from your account when they send
you a private message (PM), within spending limits you set. Version 1.2.12 is a
preview.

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

## Using TipBot

TipBot only reacts to **private messages from the broadcaster** whose room you
have open, while that PM conversation is open and the tab is in front. It
ignores public chat and messages you send yourself.

| Panel switch | Broadcaster PMs you | TipBot |
|---|---|---|
| **Number tips** | a number on its own, like `10` | tips that amount |
| **Random** (Min, Max) | `tip random` | tips a random amount from Min to Max |
| **Guess game** (Target) | a number on its own | treats it as a guess (see below) |
| **Regex tipping** (rules) | a message matching one of your rules | tips the rule's amount for each match |

Every tip is checked against your spending limits first, and asks you to
confirm while **Confirm before tipping** is on.

### The panel

- **Spending limits** (amber box) — **Max tip** is the biggest single tip;
  **Limit per page** is the most TipBot may tip in total on this page;
  **Rate / min** is the most it may tip in any rolling minute. `0` blocks
  tips and `-1` means unlimited. **Confirm before tipping** asks before every
  tip; turning it off shows a warning, and it switches back on whenever you
  reload the page.
- **Number messages** — **Number tips** or **Guess game**, one at a time:
  turning one on turns the other off. Turning the guess game off leaves Number
  tips off until you switch them on.
- **Random tips** — the range used for `tip random`.
- **Regular expressions** — your own word or emoji rules. Each rule has a
  pattern, **Tokens / match**, **Ignore case** and its own **Enabled** switch.
  Each match in a message counts, so "good boy good boy" counts twice. If a
  message matches several rules, only the first enabled rule in the list is
  used. Example: `bad\s*boy` with Ignore case matches any message containing
  "bad boy".
- **Spending** — shows what your account has tipped today, over 14 days and in
  total, read from Chaturbate's token history (all tips, not just TipBot's;
  token purchases are left out). **Refresh** fetches only transactions since
  the last check. **Rebuild** discards the saved history and downloads it all
  again; use it if the figures look wrong. Neither button tips or spends.
  These figures are separate from **Limit per page**, which counts only
  TipBot's tips on the current page.
- **Buying** and **Stop repeat** do nothing in this version.

Settings save automatically after each change and are kept between visits.
Typing `update limits` in a chat box and pressing Enter opens the panel at the
limits; the text is not sent.

### The guess game

Type a secret number in **Target** and turn on **Guess game**. While it is on,
each number the broadcaster PMs you is a guess, and they get three per game.

- **Guesses 1 and 2:** TipBot replies in the PM with a hint naming the guess,
  the direction and the guesses left, for example
  "⬆️ 30 is too low, go higher · 2 guesses left". No tip.
- **An exact guess, at any point:** tips **double** the number, then clears
  your Target so the same number can't win again. Type a new Target to keep
  playing.
- **Guess 3:** at or below your Target, it tips the guessed amount; above it,
  nothing is tipped. Either way TipBot replies with how it ended, for example
  "⬇️ 80 is too high · No tip this time · Guess another number to play again".
- After that a new game starts with the same Target.

Guess-game tips obey your spending limits and confirmation like any other tip,
so for an exact guess to go through, **Max tip** must be at least double your
Target. If TipBot can't send a reply safely (for example, you're halfway
through typing in the PM box), it shows the reply on the status box for you to
send by hand. The guess count resets when you reload the page.

### Status box

The box in the bottom-left corner of the page shows what TipBot is doing:
**Listening** when it's ready, **Tip outside limits · nothing sent** when a
limit stopped a tip, **Submitted · check balance** after a tip, and
**Settings error · blocked** if settings couldn't load (reload the page). It
turns orange-red while confirmations are off.

### Good to know

- **Limit per page** and **Rate / min** only count TipBot's tips on the page
  you have open. They are not limits for your whole account, and reloading
  the page resets them.
- TipBot pauses if you switch tabs or minimise Chrome.
- To pause TipBot, switch it off in `chrome://extensions`.

## Not active in this version

The original version also took commands in public chat: `token balance`,
`tip balance`, `repeat`, `ladder`, `stop repeat`, `buy`, `packages`, and the
chat commands `max tip`, `limit` and `rate`. This version reacts to
broadcaster PMs only, and none of those commands do anything. Automatic token
buying is off. The code remains in the source but is not started.

## For developers

### Stack

- **WXT** — extension framework and build/zip tooling.
- **React** — floating control panel UI.
- **Tailwind CSS** — isolated styling inside a shadow-root content-script UI.
- **Main-world content script** — the bot logic runs in the page context so it
  can use Chaturbate's same-origin tipping UI.

### Source layout

- `wxt.config.ts` — WXT config, manifest metadata (version, `storage`
  permission), React module, Tailwind Vite plugin.
- `src/entrypoints/background.ts` — toolbar click handler; toggles the panel.
- `src/entrypoints/chaturbate-page.content.js` — main-world bot logic: the PM
  listener, guess game, limit checks and tipping. Legacy chat-command code is
  kept but not started.
- `src/entrypoints/chaturbate-ui.content.jsx` — React/Tailwind shadow-root UI
  entrypoint; loads the settings store.
- `src/components/TipBotPanel.jsx` — panel component and UI-to-bot message
  bridge.
- `src/components/settings-store.js` — settings in extension storage:
  validation, migration, verified writes.
- `src/entrypoints/tipbot.css` — Tailwind import and panel styles.
- `tests/settings-store.test.js` — offline tests for the settings store.

### Build and test

```sh
npm install
npm test             # offline settings-store tests
npm run build        # Chrome build in .output/chrome-mv3
npm run dev          # opens Chrome with the extension loaded
```

`npm run build:firefox`, `npm run dev:firefox`, `npm run zip` and
`npm run zip:firefox` are also available.

### Release package

The release download is `TipBot-<version>.zip`, containing a **TipBot** folder
with **START HERE.html** and the contents of `.output/chrome-mv3` renamed to
**TipBot extension**. Raise the version in `wxt.config.ts`, `package.json`,
the panel header and the status-box label before building a new release.

### Settings

Settings live in Chrome extension storage (`tipBotSettingsV2`). Every write is
validated, saved, read back and compared by value before the page uses it; if
settings can't load, tipping is blocked. Settings from older versions (page
`localStorage`) are migrated once: any `-1` (unlimited) for Max tip, Limit,
Rate / min or the buy limit becomes `0`, so users set unlimited again
deliberately. The panel and the page script talk over `window.postMessage`,
which is not a security boundary.
