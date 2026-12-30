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
npm run check   # lint, types, tests and a production build
```

## Layout

- `src/game/`: the game rules, as pure functions with no React. The random source is passed in.
- `src/random.ts`: the crypto random source used for real rolls.
- `*.test.ts`: unit tests, beside the code they test. Tests for the spec's acceptance tests carry their numbers.
