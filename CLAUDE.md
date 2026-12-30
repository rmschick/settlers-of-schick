# Settlers of Schick

A dice app for one family's Catan: Cities & Knights nights, replacing the yellow, red and ship/gate dice.

## Project

- `docs/BUILD_SPEC.md` holds the rules: stack, game rules, saved state, screens, sound and acceptance tests.
- `docs/reference-prototype.html` is the approved design. Copy its artwork, timing and sound instead of redrawing them. It won't run by itself.
- If the two disagree, the spec wins.

### Commands

- `npm install`: install the dependencies.
- `npm run dev`: open the app locally.
- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:browser`: the checks CI runs. Browser tests need Chrome, and WebKit from `npx playwright install webkit`.
- `npm run check`: all of them in order.
- `npm run preview`: serve the production build.

### Hard rules

- Never reveal the deck. No counts, deck size, pairs left or reshuffles anywhere, including accessible labels and the console.
- Use `crypto.getRandomValues` for every roll. `Math.random` is fine only for sound texture.
- Save the finished roll before its animation starts.
- Keep `src/game/` pure: no React, no browser globals, and the random source passed in.

## Working rules

Ryan's rules for every project. Where a section above is more specific, it
wins.

### Branches

- One branch per piece of work, from `main`, named `<type>/<short-name>`:
  `feat/saved-verses`, `docs/people-folder`. Milestones use `app/mN-short-name`
  when the project has milestones.
- Never commit to `main` directly.

### Commits

- Conventional commits: `<type>(<scope>): <summary>`. Types: `feat`, `fix`,
  `docs`, `build`, `ci`, `chore`, `refactor`, `test`. The scope is optional
  and names the part of the project: `feat(app):`, `build(content):`.
- When the work has a ticket, it goes in brackets after the type:
  `feat: [ADA-1027] add retry to the uploader`.
- The summary says what changed in plain English, lowercase, with no period:
  `fix(app): keep the serif italic slanted in iPhone builds`, not
  `fix: update fontFamilies.ts`.
- One logical change per commit. Don't mix a refactor with a feature.
- Never commit secrets, credentials, `.env` files, or personal data.

### Pull requests

- The title uses the same form as a commit, because the squash merge uses it
  as the commit message: `feat(app): first real builds for Android and
  iPhone`.
- Work that still needs review or verification before it can merge is opened
  as a GitHub draft PR. Don't mark it in the title.
- Open the PR when the work is done and the checks pass. Push and open PRs only
  when the project or the prompt says to. Otherwise leave the branch local for
  Ryan to review.
- Never merge. Ryan reviews and merges.
- The description lists, as short sections:
  - What was built or changed
  - How to run or test it
  - What wasn't checked, and why
  - Deviations from the design or brief, each with its reason
  - New dependencies, each with one line on why it's needed
  - Open questions for Ryan

### Code

- Structured and well documented. Every exported function, type, and
  component has a doc comment saying what it does and why it exists.
- Check required parameters at the top of a function, one `if` per parameter,
  and return or throw right away. Where `0`, an empty string, or `false` is a
  real value, check for "missing" explicitly instead of for "falsy".
- Use the language's strict mode, and avoid escape hatches such as `any`.
- Keep files small enough to review in one sitting.
- Tests sit beside the code they test, and test logic rather than pixels.
- Prefer the platform's own packages over third-party ones. Add a dependency
  only when it earns its place.

### Scope

- Plan before a large or risky change, and say what you'll touch before you
  touch it.
- Change only what the task covers. If something outside it looks wrong, say
  so in the PR instead of fixing it.
- No behavior changes in a cleanup, and no cleanup inside a feature.

### Accuracy

- Never state a cause, fact, or source you haven't confirmed. Mark anything
  unverified as unverified.
- If you couldn't run or check something, say so. Never report work as done
  when it wasn't checked.

### Accounts and secrets

- Ryan does every account step himself: signing in, signing up, approving
  devices, paying, and anything in a web console.
- Never ask for, type, or store his passwords, tokens, or keys.

### Reporting back

- End each task with a short report: the PR link, what was done, what wasn't
  checked, and questions for Ryan. Then stop and wait.
- Plain English and short sentences. No bold text.
