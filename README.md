# Chaturbate Tip Bot

<table align="center"><tr><td align="center">
<h3>⚠️ TipBot sends real tips with real tokens.</h3>
Read <a href="#before-you-use-it">Before you use it</a> before using it.<br>Start with small limits. This is a preview, not a finished product.
</td></tr></table>

A Chrome extension that tips a broadcaster from your account when they send
you a private message (PM), within spending limits you set. Version 1.2.20 is a
preview.

## Before you use it

By using TipBot you accept the following:

- **Use at your own risk.** TipBot is provided as is, with no guarantees. You
  are responsible for every tip it sends from your account. Tokens that have
  been tipped can't be got back.
- **The limits and the confirmation card are safety aids, not guarantees.**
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
   **`TipBot-1.2.20.zip`** (or the newest `TipBot-…zip`) under **Assets**.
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
   hides TipBot's buttons and panel.
7. Open a broadcaster's page. Two TipBot buttons appear; click **TipBot settings** to
   open the panel. **All limits start at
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
ignores what others say in public chat. The one exception is a phrase the
broadcaster has priced: that tips when **you** say it by PM, or in public
chat too if you switch that on.

| Panel switch | Broadcaster PMs you | TipBot |
|---|---|---|
| **Number tips** | a number on its own, like `10` | tips that amount |
| **Random** (Min, Max) | `tip random` | tips a random amount from Min to Max |
| **Guess game** (Target) | a number on its own | treats it as a guess (see below) |
| **Phrase tips** (rules) | a message containing one of your phrases | tips the rule's amount each time it appears |
| **Broadcaster can add phrases** | `good boy = 20` | saves the phrase; tips 20 when **you** say "good boy" |

Every tip is checked against your spending limits first, and asks you to
confirm while **Confirm before tipping** is on. The request appears as a card on
the right, under the TipBot buttons, and waits there, so you can keep typing. Up to three can
wait at once; pausing or leaving the page discards them. Tick
**Don't ask again until I reload** and click **Send tip** to send that tip and
turn confirmations off, the same as the switch in the panel. After that, tips
within your limits go out without asking until you reload or open another room.

### The buttons

Every page starts with the panel minimized to two buttons:

<img src="docs/images/buttons.png" width="320" alt="The TipBot settings and Pause tipping buttons">

- **⚙ TipBot settings** opens the panel. **Minimize** closes it again.
- **Pause tipping** stops all tips, replies and new phrases at once, in every
  open tab, and stays on after a reload. Click **Paused · Resume** and confirm
  to start again; messages that arrived in between are ignored. **It does not
  replace your spending limits:** a tip can go out faster than you can click,
  and a sent tip can't be recalled. Set limits you can afford to reach.

### The panel

<img src="docs/images/limits.png" width="380" alt="The panel open at Spending limits"> <img src="docs/images/phrases.png" width="380" alt="The Phrases section with a phrase added by a broadcaster">

- **Spending limits** (amber box) — **Max tip** is the biggest single tip;
  **Limit per page** is the most TipBot may tip in total on this page;
  **Rate / min** is the most it may tip in any rolling minute. `0` blocks
  tips and `-1` means unlimited. **Confirm before tipping** asks before every
  tip; turning it off shows a warning, and it switches back on whenever you
  reload the page or open another room.
- **Number messages** — **Number tips** or **Guess game**, one at a time:
  turning one on turns the other off. Turning the guess game off leaves Number
  tips off until you switch them on.
- **Random tips** — the range used for `tip random`.
- **Phrases** — your own word or emoji rules for the broadcaster's PMs. Each rule has a **Phrase**,
  **Tokens / match**, **Match case** and its own **Enabled** switch. A rule
  matches when its phrase appears anywhere in a message as whole words: `hi`
  matches "oh hi!" but not "this". With **Match case** on, capital letters
  must match too; it is off for new rules. Each appearance
  counts, so "good boy good boy" counts twice. If a message matches several
  rules, only the first enabled rule in the list is used. Regular expressions
  from older versions become phrases if they are simple; any others are
  switched off until you retype them as a phrase. After any phrase tip, all
  phrases pause for 5 seconds, and at most three phrase tips go out in any two
  minutes, whoever said them. This stops an automatic "thanks, good boy" from
  setting off tip after tip. Phrases said in between are ignored, not saved up.
- **Broadcaster can add phrases** (off by default, and needs **Phrase tips**
  on) — lets the broadcaster put a price on words you type. If they PM
  `good boy = 20`, each "good boy" in a PM you send them asks for a
  20-token tip, within your spending limits and confirmation. Turning it on
  shows a warning you must accept. Sending the same phrase with a new number
  changes the amount. New prices must be positive whole numbers within all three
  spending limits. If all three are unlimited, the maximum price is 100 tokens.
  Invalid prices leave the previous rule unchanged. These phrases are marked "from" the broadcaster, work
  only in their room, and are saved until you remove them, even if you turn
  this switch off. They tip when you say them, not when anyone else
  does. Each message you send tips once at most, and TipBot's own replies and
  tip announcements never count, so a tip can't set off another.
  **Match case** starts off. Each broadcaster can add up to 50.
- **Broadcaster's phrases: also tip when I say them in public chat** (off by
  default) — covers only phrases the broadcaster added, in their own room.
  Phrases you added yourself never tip when you say them.
- **Spending** — shows what your account has tipped today, over 14 days and in
  total, read from Chaturbate's token history (all tips, not just TipBot's;
  token purchases are left out). **Refresh** fetches only transactions since
  the last check. **Rebuild** discards the saved history and downloads it all
  again; use it if the figures look wrong. Neither button tips or spends.
  These figures are separate from **Limit per page**, which counts only
  TipBot's tips on the current page.
- **Buying** does nothing in this version.

Settings save automatically after each change and are kept between visits.
Typing `update limits` in a chat box and pressing Enter opens the panel at the
limits; the text is not sent.

### The guess game

Type a secret number in **Target** and turn on **Guess game**. While it is on,
each number the broadcaster PMs you is a guess, and they get three per game.

- **Guesses 1 and 2:** TipBot replies in the PM with a hint naming the guess,
  the direction and the guesses left, for example
  "⬆️ 30 is too low, go higher · 2 guesses left". No tip.
- **An exact guess, at any point:** TipBot replies "🎉 20 is exactly right! You got
  it!", asks to tip **double** the number, then clears
  your Target so the same number can't win again. A **Set new target** card then
  appears on the right: type the next number and click
  **Start**, or set it in the panel.
- **Guess 3:** at or below your Target, it tips the guessed amount; above it,
  nothing is tipped. Either way TipBot replies with how it ended, for example
  "⬇️ 80 is too high · No tip this time · Guess another number to play again".
- After that a new game starts with the same Target.

Guess-game tips obey your spending limits and confirmation like any other tip,
so for an exact guess to go through, **Max tip** must be at least double your
Target. If you're typing, or have a draft in the PM box, the reply waits and
goes out once the box is empty. If TipBot still can't send it, it shows the reply
on the status box for you to send by hand. The guess count resets when you reload the page.

### Status box

<img src="docs/images/status.png" width="380" alt="The status box">

The box in the bottom-left corner of the page shows what TipBot is doing:
**Listening** when it's ready, **PAUSED** while tipping is paused, **Tip outside limits · nothing sent** when a
limit stopped a tip, **Submitted · check balance** after a tip, and
**Settings error · blocked** if settings couldn't load (reload the page). It
turns orange-red while confirmations are off.

### If something isn't working

**Try refreshing the page first.** That fixes most problems, including chat
messages that stop going through. Then open your PM with the broadcaster again
and wait for the status box to say **Listening**.

- **Check your token balance before repeating a tip**, in case it was sent.
- Refreshing sets the **Limit per page** and **Rate / min** counts back to zero
  and turns **Confirm before tipping** back on. Your settings and phrases are
  kept.
- Look for a tip request waiting on the right side of the page. No tip is sent until
  you click **Send tip**.
- Still stuck? Read the status box, which usually gives the reason. After an
  update, also click the reload arrow on the TipBot card in
  `chrome://extensions`, then refresh the page.

### Good to know

- **Limit per page** and **Rate / min** only count TipBot's tips on the page
  you have open. They are not limits for your whole account, and reloading
  the page resets them.
- TipBot pauses if you switch tabs or minimise Chrome.
- To pause TipBot, click **Pause tipping**.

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
- `src/components/phrase-match.js` — finds a rule's phrase in a message and reads
  "phrase = price" messages.
- `src/components/pm-inbox.js` — picks out new PMs and never replays old ones.
- `src/entrypoints/tipbot.css` — Tailwind import and panel styles.
- `tests/` — offline tests for the settings store, phrases and PM reading.

### Build and test

```sh
npm install
npm test             # offline tests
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
