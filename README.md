# Settlers of Schick

A dice app for our family's Catan: Cities & Knights nights. It replaces the yellow, red and ship/gate dice.

- Rules and behavior: [docs/BUILD_SPEC.md](docs/BUILD_SPEC.md)
- Approved design: [docs/reference-prototype.html](docs/reference-prototype.html), for reference only. It won't run by itself.

## Run it

Needs Node 24 or newer.

```sh
npm install
npm run dev     # open the app locally
npm test        # unit tests
npm run test:browser   # browser tests, using your installed Chrome
npm run check   # lint, types, both kinds of tests and a production build
```

## Layout

- `src/game/`: the game rules, as pure functions with no React. The random source is passed in.
- `src/table/` and `src/newgame/`: the two screens.
- `src/raid/` and `src/sound/`: the raid scene and every sound.
- `src/art/`: artwork copied from the prototype.
- `src/random.ts`: the crypto random source used for real rolls.
- `*.test.ts` and `*.e2e.ts`: unit and browser tests, beside the code they test. Tests for the spec's acceptance tests carry their numbers.
