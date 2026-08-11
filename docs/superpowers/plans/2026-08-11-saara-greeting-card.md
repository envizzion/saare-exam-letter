# The Path to Tomorrow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a mobile-first, seven-scene animated greeting-card journey from Pasii to Saara that ends with reassurance and a good-luck message for her A/L examinations.

**Architecture:** Serve one semantic HTML document whose scenes remain readable without JavaScript, enhance it with a small ES-module state layer, and render artwork with inline SVG and CSS. Keep navigation state pure and independently testable; isolate browser event wiring and atmospheric effects in a separate controller.

**Tech Stack:** HTML5, CSS3, inline SVG, vanilla JavaScript ES modules, and Node.js built-in test runner.

## Global Constraints

- Static hosting only: no backend, build step, runtime dependencies, remote fonts, or remote artwork.
- Support portrait phone viewports from 320 CSS pixels upward.
- Include all seven approved scenes and the approved final letter.
- Treat three A’s and Moratuwa University as hopes, never conditions for affection.
- Omit body-focused and spanking references.
- Provide touch, mouse, progress-trail, and keyboard navigation.
- Preserve the scene across refreshes where local storage is available.
- Preserve no-JavaScript readability and respect `prefers-reduced-motion`.
- Make touch targets at least 44 by 44 CSS pixels.

## File Map

- `index.html` — semantic story, seven scenes, SVG illustrations, controls, and fallback reading order.
- `styles.css` — theme, layouts, responsive presentation, transitions, illustrations, focus, and reduced motion.
- `story-state.js` — pure scene clamping, movement, and stored-state parsing.
- `app.js` — scene controller, persistence, input handling, interactive reveals, cursor glow, and sparkles.
- `tests/story-state.test.js` — state boundary and transition tests.
- `tests/static-contract.test.js` — content, accessibility, style, and controller contract checks.
- `package.json` — dependency-free test command.

---

### Task 1: Semantic Story Skeleton

**Files:** Create `index.html`; use existing `package.json` and `tests/static-contract.test.js`.

**Interfaces:** Produce seven `[data-scene]` sections numbered 0–6 and hooks `#story`, `#progress`, `#previous-scene`, `[data-next]`, `[data-replay]`, and `[data-progress]`.

- [ ] Run `npm test`; expect `ENOENT` for `index.html`.
- [ ] Create `index.html` with a skip link, ambient decoration marked `aria-hidden`, seven sections, seven `<h2 tabindex="-1">` headings, buttons for subject stars/futures/keepsakes/navigation, the approved final letter, and `<noscript>` guidance.
- [ ] Include inline SVG illustrations for the envelope, three subjects, possible futures, Moratuwa arch, bike-to-beach journey, keepsakes, sunrise, and promised bird.
- [ ] Run `npm test`; expect the two static contract tests to pass.
- [ ] Commit with `git add index.html package.json tests/static-contract.test.js && git commit -m "feat: add Saara story content"`.

### Task 2: Tested Navigation State

**Files:** Create `story-state.js` and `tests/story-state.test.js`.

**Interfaces:** Export `clampScene(index, sceneCount)`, `moveScene(current, direction, sceneCount)`, and `parseStoredScene(value, sceneCount)`, each returning a valid integer scene index.

- [ ] Write tests asserting clamping at -3/22, forward/back transitions at both boundaries, and parsing of `"5"`, `"99"`, `"hello"`, and `null`.
- [ ] Run `node --test tests/story-state.test.js`; expect `ERR_MODULE_NOT_FOUND`.
- [ ] Implement the three pure functions using finite-number checks, integer truncation, and 0…`sceneCount - 1` clamping.
- [ ] Run `npm test`; expect five passing tests.
- [ ] Commit with `git add story-state.js tests/story-state.test.js && git commit -m "feat: add tested story navigation state"`.

### Task 3: Mobile Storybook Presentation

**Files:** Create `styles.css`; modify `tests/static-contract.test.js`.

**Interfaces:** Consume scene and control classes from `index.html`; activate enhanced layout only under `html[data-ready="true"]`; provide `--pointer-x` and `--pointer-y` cursor-light variables.

- [ ] Add a failing stylesheet contract checking `env(safe-area-inset-bottom)`, `:focus-visible`, 44-pixel targets, and `@media (prefers-reduced-motion: reduce)`.
- [ ] Run `npm test`; expect `ENOENT` for `styles.css`.
- [ ] Add forest/ivory/gold/blue/rose tokens, paper texture, fluid typography, vertically readable fallback layout, full-viewport enhanced scenes, safe-area spacing, and responsive desktop framing.
- [ ] Style the envelope, subject orbit, future cards, university horizon, bike/wave path, memory tree, keepsakes, sunrise letter, bird, firefly navigation, cursor glow, and scene transitions.
- [ ] Add visible focus, disabled states, adequate contrast, 44-pixel targets, and reduced-motion overrides.
- [ ] Run `npm test`; expect the stylesheet contract to pass.
- [ ] Commit with `git add styles.css tests/static-contract.test.js && git commit -m "feat: style the animated storybook journey"`.

### Task 4: Browser Interaction Controller

**Files:** Create `app.js`; modify `tests/static-contract.test.js`.

**Interfaces:** Consume the three state exports and DOM hooks. Produce `showScene(index, { focus = true } = {})`, storage key `saara-story-scene`, active/inert scene states, and input effects.

- [ ] Add a failing controller contract checking the state import, storage key, `touchstart`, `touchend`, `keydown`, and reduced-motion query.
- [ ] Run `npm test`; expect `ENOENT` for `app.js`.
- [ ] Implement safe local-storage restoration, scene/progress/previous-control updates, heading focus, and persistence.
- [ ] Wire next, previous, replay, completed fireflies, Arrow/Page/Space/Enter keys, and vertical swipes over 48 pixels.
- [ ] Implement non-blocking subject, future, and keepsake reveals with `aria-pressed` state.
- [ ] Implement requestAnimationFrame cursor glow and removable tap sparkles, suppressing particles under reduced motion.
- [ ] Set `data-ready="true"` only after initialization and run `npm test`; expect all contract and unit tests to pass.
- [ ] Commit with `git add app.js tests/static-contract.test.js && git commit -m "feat: add guided story interactions"`.

### Task 5: End-to-End Verification and Polish

**Files:** Modify `index.html`, `styles.css`, `app.js`, and tests only for observed defects.

**Interfaces:** Produce a complete static app with no horizontal overflow, functional navigation, persistence, accessible focus, and resilient fallback modes.

- [ ] Run `npm test`; require a zero exit status.
- [ ] Serve with `python3 -m http.server 4173` and verify HTTP 200.
- [ ] Inspect all seven scenes at 320, 375, 390, and 430 CSS pixels: no clipping/overflow, controls remain visible, and progress does not cover content.
- [ ] Exercise next/previous/progress/replay, all documented keyboard keys, swipe navigation, scene-four refresh restoration, subject/future/keepsake reveals, and cursor/tap effects.
- [ ] Verify reduced-motion behavior and JavaScript-disabled reading order.
- [ ] For each defect, add a feasible regression assertion, make the smallest fix, rerun `npm test`, and repeat the relevant browser check.
- [ ] Commit verified polish with `git add index.html styles.css app.js tests && git commit -m "fix: polish mobile story experience"`.
- [ ] Confirm final state with `git status --short && git log --oneline -6`.
