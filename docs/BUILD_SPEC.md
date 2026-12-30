# Settlers of Schick: build spec

A dice app for one family's Catan: Cities & Knights nights. It replaces the yellow die, the red die and the ship/gate die. Numbers come from a shuffled deck, so every total comes up as often as it should. One person rolls on one shared screen, usually a Windows laptop.

Use `reference-prototype.html` as the source of truth for look, artwork, timing and sound. It was written for a design canvas and will not run by itself. Lift its deck functions, tile and castle artwork, `Sound` class, keyframes and styles. Replace its template tags (`sc-for`, `sc-if`, `{{ }}`) with components.

## Stack

- Vite, React, TypeScript, plain CSS. No backend, accounts, analytics or network calls while playing.
- `vite-plugin-pwa` for the manifest and offline cache.
- Self-host the fonts (Cinzel, Alegreya Sans) so they work offline.
- Static hosting over HTTPS. Default to GitHub Pages.
- Keep game rules in `src/game/` as pure functions with no React imports. A random source is passed in as an argument so tests can seed it.

## Game rules

### Number deck

1. The deck holds every (yellow, red) pair whose total is in play, once each. Each total therefore appears `6 - |7 - total|` times.
2. The default totals are 3 to 11, which gives 34 pairs: 3 twice, 4 three times, up to 7 six times, then back down to 11 twice.
3. Shuffle with Fisher-Yates using unbiased integers from `crypto.getRandomValues`. Do not use `Math.random` for rolls.
4. Each roll takes one pair. Shuffle a new deck only when the current one is empty.
5. The same total may come up back to back. Once a total has used its share, it cannot return until the next deck.
6. Never show the counts, the deck size, the pairs left, or that a reshuffle happened.

Store pairs, not totals. The red die decides progress cards, so it has to be a real die value.

### Ship/gate die

- Six faces: three ships, one yellow gate (Trade), one blue gate (Politics), one green gate (Science).
- Default: independent and random on every roll.
- Option "Even out the ship die": draw from a shuffled bag of the six faces and refill it when empty.

### Barbarian track

- Position comes from history: the number of ships rolled, modulo 7. Do not store it separately.
- The seventh ship is an attack. The ship stays at the town until the next roll, then a new voyage starts.

### Text after each roll

| Result | Headline | Detail |
| --- | --- | --- |
| Gate | `Blue, red 3, yellow 5` | `Take a progress card if you have Politics level N or higher.` N is `max(1, red - 1)`. Leave off "or higher" at level 5. |
| Ship, 1 to 6 | `The ship advances` | `Move the barbarians one space closer.` |
| Ship, 7 | `The barbarians attack` | `Settle the battle before anything else. The next ship starts a new voyage.` |

When the total is 7, add `Then move the robber.` Before the first attack, add `The robber stays put until the first attack.` instead.

### Undo

Undo removes the last roll and puts its pair and ship face back on top. Rolling again gives the same result, so nobody can fish for a better one.

## Saved state

```ts
type Face = 'ship' | 'trade' | 'politics' | 'science'
type Game = {
  version: 1
  nums: number[]                    // totals in play, always includes 7
  evenShip: boolean
  deck: [yellow: number, red: number][]
  shipBag: Face[]
  history: [yellow: number, red: number, face: Face][]
}
```

- Keep it in `localStorage`. Save the finished roll before the dice animation starts, so a refresh cannot change it.
- A refresh restores the same game, dice, ship position and history. An attack does not replay on refresh.
- Only "Start new game" or clearing site data resets the game.
- If the saved data is missing or invalid, start a new game. If storage is blocked, keep playing in memory.
- Save the sound setting separately so it survives a new game.
- The prototype opens on a sample game. The real app must open on a fresh one.

## Screens

### Table

- Header: "Settlers of Schick", then Table, New game and the sound switch.
- Map: hex sea tiles leading to a walled town, eight route markers and the ship.
- Tray: the total, then the dice in this order: gate, red, yellow.
- Right side: headline, detail, Roll, Undo and the number of ships left before landing.
- Bottom: the history track.

As the ship advances:

| Space | 0 | 1 | 2 | 3 | 4 | 5 | 6 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Crew on deck | 1 | 2 | 3 | 4 | 6 | 7 | 9 |

The crew sways up to space 3 and jumps from space 4. The sea darkens with each space from 2. The town's torches light at space 4.

### History track

- One horizontal strip that scrolls. Each stop shows the exact gate, red and yellow dice, with a dot below on a dotted line.
- The newest entry is at the right end and is the roll before the current one. A new entry slides in from the right and the strip returns to that end.
- It scrolls by touch, mouse wheel, arrow buttons and keyboard.

### New game

- Honeycomb of number tiles: 3, 5, 7, 9, 11 above 2, 4, 6, 8, 10, 12.
- Color shows how common a number is: gray, yellow, orange, then red. Tiles out of play are dark.
- 7 is locked in and shows a padlock. 2 and 12 start out of play.
- The ship die option, then "Start new game" with the note "This ends the current game."

### Raid scene

Full screen, 10.5 seconds, starts when the seventh ship settles. It closes by itself or on Skip.

| Time | Picture | Sound |
| --- | --- | --- |
| 0 to 3 s | Ship comes out of the dark and sails in across a red moon | Two war horn calls, drums building |
| 3 s | Ship hits the beach, flash and shake | Crash |
| 3.2 to 7.5 s | Sixteen raiders run ashore, fire arrows fly | Trumpets, faster drums |
| 4.7 s on | The castle catches fire, smoke and embers rise | Fire |
| 6.3 s | Second flash and longer shake | Crash |
| 7.4 s | Castle ablaze | Final horn and trumpet |

Flashing, by brightness and by saturated red, as WCAG 2.3.1 defines them:

- At 1024 x 768, less than 15% of any 341 x 256 block may flash more than 3 times in one second. WCAG allows 25%.
- At 1366 x 650, 1536 x 730 and 1920 x 1080, the same block stays under 25%.
- Two things differ from the prototype for this reason. The shakes are slower: 0.95 seconds a cycle, one cycle at 3 s and two at 6.3 s. The ship starts half as far away and fades in.

Framing, at every window size:

- The whole ship, every raider from head to foot, the beach and the whole castle with its flames stay visible between the black bars, even at the end of the slow zoom.
- The picture is never stretched, and leftover space shows more of the scene. Wide windows get more sea and hills on the left, and more land and wall on the right. Tall windows get more sky above, and more sea and sand below.
- The title never covers the ship or the castle. It gets smaller on short windows.
- The black bars stay slim. Skip is at least 44 px tall and sits inside the bottom bar.
- This differs from the prototype, which cropped the picture to fill the window.

Afterward the table shows the ship landed and the town burning until the next roll, with a "Watch the raid again" button. The scene does not say who won the battle.

## Sound

- All sound is made with Web Audio. There are no audio files.
- Cues: dice clatter with three knocks, one drumbeat per space sailed, a horn from space 4, and the raid.
- Create the audio context on the first click, because browsers block it before then.
- Skip and mute fade the sound out within half a second. The output must not clip.

## Accessibility and motion

- With reduced motion on, dice settle at once and the raid scene does not open. The sound still plays and the text still announces the attack.
- Every control works by keyboard, has a visible focus ring and is at least 44 px tall.
- The raid scene takes focus when it opens and gives it back when it closes. Escape skips it.
- Never rely on color alone. Gates and ships have their own icon and an accessible name.

## Install and share

- Windows: installs from Edge or Chrome and opens in its own window.
- iPhone: Share, then Add to Home Screen in Safari. Include the Apple touch icon.
- Works offline after the first visit.
- An update must never erase a game in progress. Load the new version on the next launch, not mid-game.
- On laptop and desktop windows, the whole table fits with no page scrolling, including the full history track. This holds at 1280 x 585, 1366 x 650, 1280 x 720, 1536 x 730, 1920 x 950 and 1920 x 1080.
- On windows larger than 1280 x 860, the tray, total, dice, result text and buttons grow with the window. The map keeps to about a third of the height.
- When height is short, the map shrinks first, then spacing, then the tray and dice. The map is never stretched or cropped. Extra sea on the left and land on the right fill the width.
- Buttons stay at least 44 px tall and text at least 16 px.
- On phones, Roll is visible without scrolling, and nothing scrolls sideways. The page may scroll to reach the history track.

## Acceptance tests

1. Over 1,000 full decks, every total appears exactly `6 - |7 - total|` times in each deck. Repeat with several custom sets of numbers.
2. With the default numbers, two 3s in a row do occur, and a third 3 never appears within the same deck.
3. The random ship die lands within 1 percentage point of 50% ships over 100,000 rolls. The evened-out die gives exactly 3 ships in every 6.
4. Undo then Roll returns the same three dice, including when the undone roll was the first of a new deck.
5. Refreshing during the dice animation shows the saved result, and the history grows by exactly one.
6. After six ships, the seventh opens the raid. After Skip or 10.5 seconds, the table shows the town burning.
7. No text or accessible label on any screen reveals counts, deck size or a reshuffle.
8. 7 cannot be turned off.
9. The installed app starts a game, rolls and restores it with the network off.
10. Corrupt saved data opens a fresh game with no crash.

## Later, not now

- Everyone joins from their own phone, enters their cities and active knights, and the raid ends in a win or a loss. This needs a server.
- Keep the raid's ending separate from the rest of the scene so a "defended" ending can be added.
