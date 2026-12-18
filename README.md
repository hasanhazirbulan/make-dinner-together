<p align="center">
  <img src="docs/images/banner.png" alt="Make Dinner Together: two phones, one recipe. Six dishes: black bean tacos, lemon chickpea pasta, halloumi wraps, shakshuka, veggie fried rice and peanut noodle bowls." width="100%">
</p>

<p align="center">
  <a href="https://make-dinner-together.netlify.app"><b>🍳 Open the live app</b></a>
  &nbsp;·&nbsp; <a href="#-run-it-on-your-wi-fi">💻 Run it locally</a>
  &nbsp;·&nbsp; <a href="#-under-the-hood">🧠 How it works</a>
</p>

Make Dinner Together turns a recipe into a plan for **two cooks with two phones**. Each phone shows only that cook's next step. Timers are shared live, either cook can hand off a step, and both phones show "Dinner's ready" at the end. There are no accounts, and the only thing you share is the invite link.

## Project retrospective

**Problem.** Two cooks can duplicate work and disagree on timing.

**Engineering decision & trade-off.** Use dependency-based recipe steps and conditional versioned state writes with server deadlines.

**What changed / evidence.** The two-phone workflow coordinates tasks and handoffs; tests walk recipes on SQLite and Blobs. Real kitchen time saved is not measured.

**What I would do differently today.** Observe pairs cooking and compare time-to-completion with ordinary recipes; improve offline recovery and accessibility.


## 🎬 See it in action

<p align="center">
  <img src="docs/images/demo.gif" alt="Animated demo: Alex and Sam pick black bean tacos, share an invite, cook their own steps with shared timers, hand off the filling, hear the time's-up alarm, and finish dinner together." width="600">
</p>

<sub>Recorded from the real app by <code>docs/capture.mjs</code>: two browser phones cooking the black bean tacos. Frame 9 skips ahead seven minutes so you don't have to wait for the timer.</sub>

## 🍽️ How a dinner works

<p align="center"><img src="docs/images/how-it-works.png" alt="Four steps: 1 pick a recipe, 2 send the invite, 3 cook in parallel with shared timers, 4 hand off steps and finish." width="100%"></p>

Every recipe is planned for two cooks working in parallel. Steps that need the other cook's work wait for it, so you never chop salsa onions that haven't been diced yet:

<p align="center"><img src="docs/images/timeline.png" alt="Timeline for black bean tacos: Cook 1 preps beans, softens onion, cooks the filling, sets it out and fills the tacos; Cook 2 chops toppings, mixes salsa, warms tortillas and tops the tacos. 22 minutes together instead of 34 alone." width="100%"></p>

| | Recipe | Together | Who does what |
|---|---|:---:|---|
| 🌮 | **Black Bean Tacos** | 22 min | One cook makes the spiced bean filling, the other makes the salsa and warms the tortillas |
| 🍝 | **Lemon Chickpea Pasta** | 24 min | Spaghetti on one side, crispy garlic chickpeas and garnish on the other |
| 🌯 | **Crispy Halloumi Wraps** | 18 min | Golden halloumi and warm flatbreads, plus slaw and mint yogurt |
| 🍳 | **Shakshuka with Herb Yogurt** | 28 min | Pepper and tomato sauce, then eggs, toast and herb yogurt |
| 🍚 | **Veggie Fried Rice** | 16 min | Wok work on one side, eggs and sauce on the other |
| 🥜 | **Peanut Noodle Bowls** | 21 min | Crispy tofu, noodles, peanut sauce and crunchy vegetables |

All six are vegetarian and serve two. The list of ingredients, the equipment and every step are in the app before you start.

## ✨ Made for a busy kitchen

| | |
|---|---|
| ⏱️ **Shared timers** | Both phones count down from the same deadline on the server, so they always agree. Running late? *Need 2 more minutes* extends the timer for both of you. |
| 🔔 **Time's-up alarm** | Your phone chimes and vibrates, and the timer pulses red. The app never marks food done on its own; you confirm when it really is. |
| 🤝 **Handoffs** | *Ask Sam to take over* sends one step, with its timer still running, to your partner's phone. Their phone chimes so they don't miss it. |
| ↶ **Undo** | Tapped *Step done* too early? Undo works until the next step that depends on it has started. |
| 📶 **Patchy Wi-Fi friendly** | Taps retry by themselves and count only once. If a tap can't count, for example because your partner just took that step, a short message says why. |
| 📱 **Installable app** | Add it to your home screen and it opens full screen, keeps the screen awake and offers to *continue cooking* where you left off. |

### Install it on your phone

- **Android (Chrome):** tap **Install app** in the header, or choose it from the browser menu.
- **iPhone (Safari):** tap **Share**, then **Add to Home Screen**.

Installing, opening without internet and keeping the screen awake all need HTTPS, which the [live app](https://make-dinner-together.netlify.app) has. On iPhone the installed app keeps its storage separate from Safari, and invite links always open in Safari. Start or join a session where you plan to cook.

## 💻 Run it on your Wi-Fi

You need Node 22.13+ (or Node 24). No packages, accounts or API keys.

```sh
npm start          # or double-click Start.command on a Mac
```

1. Keep the computer awake and both phones on the same trusted Wi-Fi. Allow incoming connections if asked.
2. Open the printed LAN address (usually `192.168.x.x` or `10.x.x.x`) on the first phone. The loopback address only works on the computer itself.
3. Pick a recipe, start a session and share the invite. For a one-browser demo, choose **Try it on this device** and join in the new tab.
4. To reconnect, reopen the same URL in the same browser. Keep the server running until you both finish.

The local server uses plain HTTP and is meant for a trusted network only. Stop it with Ctrl+C. Sessions are saved in `dinners.sqlite`; delete that file while the server is stopped to clear them all.

## 🧠 Under the hood

<p align="center"><img src="docs/images/architecture.png" alt="Both phones send requests to one fetch handler, src/api.js, which stores kitchens in SQLite locally, Netlify Blobs in production, or Cloudflare D1." width="100%"></p>

- **One fetch handler, three homes.** `src/api.js` runs unchanged on Node with SQLite (`server.mjs`), Netlify Functions with Blobs (`netlify/`), and Cloudflare Workers with D1 (`worker/`, `drizzle/`). The storage interface has four methods: `get`, `insert`, `update` and `purge`.
- **No lost taps.** Every write is conditional: a version number in SQL, an ETag in Blobs. If both cooks tap at the same moment, one write wins and the other is retried against the fresh state.
- **Clocks that agree.** The server stores timer deadlines, and each phone estimates its offset from the server clock on every poll.
- **Privacy by default.** Each cook holds a random key in local storage, and invites are unguessable links. Anyone with an unused invite can take the second seat. Clearing site data loses your seat. Sessions are deleted after a week.
- **One page, no framework.** `compile.mjs` inlines the HTML, CSS, JavaScript, food art, icons, manifest and service worker into a single `worker/index.js`.

<details>
<summary><b>Project layout</b></summary>

```
src/
  recipes.js     recipes and step dependencies (shared by server and browser)
  api.js         game rules, storage interface, routes
  client.js      the phone UI: rendering, polling, timers, alarms, install
  page.html, style.css, sw.js, menu.jpg, art/, icons/
server.mjs       local Node server with SQLite
netlify/         Netlify Function and Blobs storage adapter
worker/index.js  generated bundle (run npm test or node compile.mjs)
docs/            README images, demo GIF and the scripts that make them
```
</details>

## 🧪 Develop and test

Edit files in `src/`, then:

```sh
npm test           # rebuild, then cook every recipe end to end on SQLite and Blobs
```

The tests also check that each recipe's advertised time matches its critical path, that steps only wait on earlier steps, and that the waiting messages, refusals, undo, alarms and storage edge cases behave as expected.

**Optional browser test.** This launches two Chromium browsers against a temporary server:

```sh
npm install --no-save playwright && npx playwright install chromium
node browser-test.cjs
```

**Refresh the README visuals** after changing recipes or the UI:

```sh
node docs/capture.mjs && python3 docs/make-gif.py    # needs Playwright and Pillow
```

<details>
<summary><b>Manual two-browser checklist</b></summary>

1. Create the tacos as Alex in browser A, and join as Sam in browser B.
2. Start both prep timers. Complete the bean prep, the onion and the topping prep.
3. Start the filling, add two minutes, and check that B can still make the salsa.
4. Finish the salsa and check that B waits for the filling.
5. Ask B to take over the filling. Accept, reload A, and compare the timers.
6. Finish the filling on B. Warm the tortillas on B while A sets out the filling.
7. Fill on A and top on B. Both screens should show **Dinner's ready**.
</details>

To change the app icon, edit `src/icons/icon.svg`, then re-render `icon-180.png`, `icon-192.png` and `icon-512.png` from it at those sizes.

## 🚀 Deploy

The app is live at **https://make-dinner-together.netlify.app**, from the Netlify project `make-dinner-together`.

```sh
npm install        # only deploying needs a package: @netlify/blobs
npm test && npm run deploy
```

Deploying needs the Netlify CLI, logged in to the account that owns the project. On Netlify, `netlify/functions/app.mjs` serves every path, and sessions live in the Blobs store `kitchens`.

**Cloudflare Workers** also works: run `npm run build` to produce `dist/`, add a D1 binding named `DB`, and apply `drizzle/0000_kitchens.sql`.

<p align="center"><sub>Cooked up with 🍅, 🧄 and a lot of shared timers.</sub></p>
