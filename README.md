# Settlers of Schick

A dice app for our family's Catan: Cities & Knights nights. It replaces the yellow, red and ship/gate dice.

- Rules and behavior: [docs/BUILD_SPEC.md](docs/BUILD_SPEC.md)
- Approved design: [docs/reference-prototype.html](docs/reference-prototype.html), for reference only. It won't run by itself.

## Install it

The app lives at https://rmschick.github.io/settlers-of-schick/. Open that page once with the internet on, then follow the steps for your device. After that it works without the internet.

Windows, with Edge:

1. Open the page.
2. Click the three dots at the top right, then More tools, then Apps.
3. Click "Install this site as an app", then Install.

Windows, with Chrome:

1. Open the page.
2. Click the three dots at the top right, then "Cast, save, and share".
3. Click "Install page as app", then Install.

iPhone, with Safari:

1. Open the page.
2. Tap the Share button, the square with an arrow pointing up. If you don't see it, tap the three dots first.
3. Scroll down and tap "Add to Home Screen", then Add. If you see "Open as Web App", leave it on.
4. Open the app from its new icon once while the internet is still on.

Android, with Chrome:

1. Open the page.
2. Tap the three dots at the top right, then "Add to Home screen".
3. Tap "Install app", then Install. Some phones only ask once.

Good to know:

- The game is saved on that one device. Clearing the browser's data erases it.
- To get a new version, open the app with the internet on, then close it completely, along with any browser tabs showing it. The next time you open it, it's the new one. Your game stays.

## Run it

Needs Node 24 or newer.

```sh
npm install
npm run dev     # open the app locally
npm test        # unit tests
npx playwright install webkit   # once, before the browser tests
npm run test:browser   # browser tests, in your installed Chrome and in WebKit, Safari's engine
npm run check   # lint, types, both kinds of tests and a production build
```

## Publishing

Every merge to `main` runs all the checks, then publishes to GitHub Pages. If a check fails, nothing is published.

## Layout

- `src/game/`: the game rules, as pure functions with no React. The random source is passed in.
- `src/table/` and `src/newgame/`: the two screens.
- `src/raid/` and `src/sound/`: the raid scene and every sound.
- `src/art/`: artwork copied from the prototype.
- `src/offline.ts`: makes the app work without the internet.
- `public/`: the app icon in every size. `scripts/icons.mjs` draws them, with `npm run icons`.
- `src/random.ts`: the crypto random source used for real rolls.
- `*.test.ts` and `*.e2e.ts`: unit and browser tests, beside the code they test. Tests for the spec's acceptance tests carry their numbers.
