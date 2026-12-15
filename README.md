# Make Dinner Together

Use Node 22.13+ or Node 24. No package installation, accounts or API keys required.

1. Run `npm start` in this directory. On a Mac you can also run Start.command.
2. Keep the computer awake and both phones on the same trusted Wi-Fi. Allow incoming connections if prompted. Open the printed LAN address (usually 192.168.x.x or 10.x.x.x) on the first phone. The loopback address only works on the server computer.
3. Pick a recipe, check ingredients, start a session and share the invite. The other cook opens the link and enters a name. For a one-browser demo, choose Try it on this device and join in the new tab.
4. Reopen the same URL in the same browser to reconnect. For the demo guest, retain the second=1 parameter. Keep the server running until both cooks finish.

## Install it like an app

Make Dinner Together is a Progressive Web App. On Android, Chrome offers Install app in the header or browser menu. On iPhone, open it in Safari, tap Share, then Add to Home Screen. It then opens full screen from its own icon, and the home screen offers to continue the kitchen you were cooking in.

Installing, offline launch and keeping the screen awake need HTTPS (or localhost on the server computer). Over the plain-HTTP local server phones can still add a home-screen shortcut, but it opens as a normal browser tab. Host the Worker on HTTPS for the full app experience. On iPhone the installed app keeps its own storage separate from Safari, so start and join a session in the same place you will cook in, and remember invite links open in Safari.

To change the icon, edit src/icons/icon.svg and re-render icon-180.png, icon-192.png and icon-512.png from it at those sizes.

## Implementation

The Node adapter serves the same fetch handler as the Worker. SQLite persists sessions in dinners.sqlite. Each session uses two random credentials in local storage and an unguessable invite. Anyone with an unused invite can take the second spot. Clearing site data loses your seat. Sessions are deleted a week after they were created. The local server is for a trusted network only and uses plain HTTP. Stop with Ctrl+C. Delete dinners.sqlite while stopped to clear all sessions.

When one of your timers reaches zero the phone chimes and vibrates, and it does the same when your partner asks for a hand. Sound starts working after your first tap. Over HTTPS the screen stays awake while cooking; the plain-HTTP local server cannot ask for that, so turn off auto-lock instead. Undo reopens your last finished step until the next step that depends on it has started. Visible pages poll every second and on wake. The server stores deadlines and clients estimate server clock offset. A timer reaching zero never marks food done. Confirm when the food is ready. A delay extends the current deadline or untimed estimate, while dependent work waits for actual completion. Handing off a task transfers just that step, including its timer. If you hold two steps, switch between them below the main instruction. Taps retry automatically on a flaky connection and are applied at most once. If a tap is refused, for example because your partner just took that step, a short message explains why.

Edit src, then run npm test to regenerate worker/index.js and run the two-client simulation. Run npm run build to produce the Worker artifact. Hosted Worker deployments need a DB binding and drizzle/0000_kitchens.sql applied. For account-free remote access use a host that allows anonymous requests.

## Deploy

Live at https://make-dinner-together.netlify.app (Netlify project make-dinner-together). To redeploy after changes, run `npm test`, then `npm run deploy`. That needs the Netlify CLI logged in to the account that owns the project.

On Netlify, netlify/functions/app.mjs serves every path with the same fetch handler and stores sessions in Netlify Blobs (store "kitchens"), through netlify/blob-store.mjs. Writes are conditional on the ETag, so simultaneous taps behave the same as with SQLite. `npm install` is only needed for deploying; `npm start` and `npm test` use Node alone.

## Manual browser check

Create tacos as Alex in browser A. Join as Sam in B. Start both prep timers. Complete bean prep, onion and topping prep. Start filling, add two minutes and check B can still make salsa. Finish salsa and check B waits for filling. Ask B to take over the filling. Accept, reload A and compare timers. Finish filling on B. Warm tortillas on B while A sets out filling. Fill on A, top on B, and check both screens for Dinner’s ready.

An optional browser test starts a temporary server with an in-memory database and launches two Chromium instances. Run `npm install --no-save playwright`, `npx playwright install chromium`, then `node browser-test.cjs`. Playwright is only needed for this test.
