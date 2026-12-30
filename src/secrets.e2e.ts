import { expect, test, type Page } from '@playwright/test'
import { newGame } from './game/game'
import { gameWith, openWith, rollButton, savedGame, ships } from './e2e-helpers'

/** Everything the app may say. Any other text or label fails the test, whatever it reveals. */
const ALLOWED = [
  'Sound on', 'Sound off', 'Watch the raid again', 'Skip',
  'Settlers of Schick', 'Table', 'New game', 'Roll', 'Undo', 'Rolling', '–',
  'Barbarian ship', 'Earlier rolls, newest on the right', 'Scroll to older rolls', 'Scroll to newer rolls',
  'Ready to roll', 'The first roll starts the game.',
  'The ship advances', 'The barbarians attack', 'The barbarians have landed',
  'Set up the next game', 'Numbers in play', '7 is always in play.', 'Even out the ship die',
  'Tap a tile to put that number in or out of play. The hotter the color, the more often it comes up.',
  'Leave this off for a normal random ship die.', 'Start new game', 'This ends the current game.',
]
const FACE = '(?:Black ship|Yellow gate|Blue gate|Green gate)'
const HEADLINE = '(?:Yellow|Blue|Green), red [1-6], yellow [1-6]|The ship advances|The barbarians attack'
const CARD = 'Take a progress card if you have (?:Trade|Politics|Science) level (?:[1-4] or higher|5)\\.'
const SHIP = 'Move the barbarians one space closer\\.'
const ATTACK = 'Settle the battle before anything else\\. The next ship starts a new voyage\\.'
const ROBBER = '(?: Then move the robber\\.| The robber stays put until the first attack\\.)?'
const DETAIL = `(?:${CARD}|${SHIP}|${ATTACK})${ROBBER}`
const ALLOWED_PATTERNS = [
  '\\d{1,2}', // A die, a total or a number tile. The tests below check which.
  HEADLINE,
  DETAIL,
  `Total \\d{1,2}\\. (?:${HEADLINE})\\. ${DETAIL}`,
  'Barbarians land in (?:1 more ship|[2-7] more ships)',
  `Ship die: (?:${FACE}|rolling|not rolled yet)`,
  '(?:Red|Yellow) die: (?:[1-6]|rolling|not rolled yet)',
  `${FACE}, red [1-6], yellow [1-6]`,
  '\\d{1,2}, (?:in play|out of play|always in play)',
].map((pattern) => new RegExp(`^(?:${pattern})$`))

/** Every piece of text and every label in the page, hidden or not. */
const everythingSaid = (page: Page) =>
  page.evaluate(() => {
    const said = [document.title]
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const parent = walker.currentNode.parentElement
      if (parent?.tagName !== 'SCRIPT') said.push(walker.currentNode.textContent ?? '')
    }
    for (const el of document.querySelectorAll('*')) {
      for (const { name, value } of el.attributes) {
        if (/^(aria-(label|description|valuetext|roledescription)|title|alt|placeholder|data-.*)$/.test(name)) said.push(value)
      }
    }
    return said.map((text) => text.trim()).filter(Boolean)
  })

/** The things said that are not on the list. */
const surprises = (said: string[]) =>
  said.filter((text) => !ALLOWED.includes(text) && !ALLOWED_PATTERNS.some((pattern) => pattern.test(text)))

for (const evenShip of [false, true]) {
  test(`acceptance 7: nothing reveals the deck, ${evenShip ? 'evened out' : 'random'} ship die`, async ({ page }) => {
    const logged: string[] = []
    page.on('console', (message) => {
      // The browser reports the missing tab icon until step 5 adds it.
      if (!message.location().url.endsWith('/favicon.ico')) logged.push(message.text())
    })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openWith(page, newGame(undefined, evenShip))
    expect(surprises(await everythingSaid(page))).toEqual([])

    // 40 rolls pass the end of the first deck, where a slip about reshuffling would show.
    for (let count = 1; count <= 40; count++) {
      await rollButton(page).click()
      const said = await everythingSaid(page)
      expect(surprises(said)).toEqual([])
      // The only bare numbers are this total and two for each earlier roll.
      const [yellow, red] = (await savedGame(page)).history.at(-1) ?? [0, 0]
      const numbers = said.filter((text) => /^\d+$/.test(text))
      expect(numbers).toHaveLength(1 + 2 * (count - 1))
      expect(numbers[0]).toBe(String(yellow + red))
    }

    await page.getByRole('button', { name: 'New game', exact: true }).click()
    const said = await everythingSaid(page)
    expect(surprises(said)).toEqual([])
    expect(said.filter((text) => /^\d+$/.test(text)).sort()).toEqual(
      ['2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].sort(),
    )
    expect(logged).toEqual([])
  })
}

test('acceptance 7: nothing reveals the deck while the dice tumble', async ({ page }) => {
  await openWith(page, newGame())
  await rollButton(page).click()
  await expect(page.getByRole('heading', { level: 2 })).toHaveText('Rolling')
  expect(surprises(await everythingSaid(page))).toEqual([])
})

test('acceptance 7: nothing reveals the deck during the raid', async ({ page }) => {
  await openWith(page, gameWith(ships(6), [5, 3, 'ship']))
  await rollButton(page).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  expect(surprises(await everythingSaid(page))).toEqual([])
})
