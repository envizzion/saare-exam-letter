# The Path to Tomorrow — Design Specification

## Purpose

Create a mobile-first, static animated greeting card from Pasii to Saara for the night before her A/L examination. The experience should reassure her, celebrate their memories and her possible futures, wish her courage for Geography, Logic, and Chemistry, and promise Pasii's support regardless of her results.

## Experience

The site is a guided, seven-scene illustrated journey designed primarily for a portrait phone screen. Each scene fills the viewport. Saara advances by tapping a glowing prompt or swiping upward. Transitions visually connect adjacent scenes so that the experience feels like one continuous path rather than separate slides.

A trail of seven glowing fireflies indicates progress. Completed and current scenes can be revisited; the next scene remains the primary action. Desktop pointer movement produces a soft golden glow. On touch devices, taps create small firefly sparkles and a gentle ripple.

The experience requires no backend and must work from static hosting.

## Visual Direction

The visual style is a dreamy, hand-painted nighttime storybook. The core palette uses deep forest green, warm ivory, muted gold, moonlit blue, and restrained dusty-rose accents. Fine paper grain, botanical silhouettes, stars, and soft pools of light add depth without making the scenes busy.

Saara is represented poetically rather than as a realistic portrait: a graceful illustrated figure in flowing long frocks, with a subtly shining anklet. Her possible futures appear as equally valid paths rather than fixed expectations.

The journey begins at night and gradually moves toward sunrise. This visual progression mirrors the emotional movement from pre-exam uncertainty to reassurance and hope.

## Story Flow

### 1. A Little Path for Saara

A sealed letter rests beneath a moonlit canopy with the line, “For Saara, on the night before tomorrow.” Tapping the seal opens the letter and begins the journey.

### 2. Three Stars Before Sunrise

Geography, Logic, and Chemistry appear as three glowing stars. Each responds to touch:

- Geography reveals contour lines and a small moving compass.
- Logic connects into a calm constellation.
- Chemistry forms a delicate orbiting molecule.

The message encourages Saara to take tomorrow one question at a time.

### 3. You Don’t Need One Perfect Answer

The path branches into four dreamlike possibilities: a lecturer wearing a saree, an explorer beneath the Sinharaja canopy, a room designer arranging a welcoming interior, and a reader surrounded by books. The scene states that she does not need to decide her whole future now and that Pasii will support whichever path she chooses.

### 4. A Place Beyond Tomorrow

Moratuwa University glows beyond the trees as a hopeful destination. It is presented as something worth reaching toward, not as a condition for love or pride.

### 5. My Favourite Journeys Are With You

A playful bike ride flows into a shoreline. The scene recalls PickMe bike journeys, beach memories, and time together beneath tree shade. A winding road transforms into the line of a wave to join the two memories smoothly.

### 6. The Little Things I Keep

Tappable keepsakes reveal affectionate details: flowing frocks, a silver anklet, shared snacks, books, strong hugs, and Saara sleeping on Pasii’s lap. The writing focuses on tenderness and emotional intimacy. Body-focused and spanking references are intentionally omitted to preserve the warm exam-eve tone.

### 7. Whatever Tomorrow Brings

The night becomes sunrise. The final letter reads:

> Tomorrow, be brave—not because you have to know everything, but because you have already worked so hard to reach this moment. Geography, Logic, Chemistry… take them one question at a time. Whatever result waits beyond tomorrow, whatever path you choose, I will be beside you. I’ll love you through every dream, every change, and every uncertain little step. And yes… I’ll probably still keep saying “three A’s,” because I believe in you that much.

A small animated bird lands beside the three-A reminder, recalling Pasii’s promised gift. The ending remains visible for rereading and offers a gentle replay action.

## Interaction and Motion

- Tapping the primary prompt or swiping upward advances one scene.
- Swiping downward or tapping a completed firefly revisits earlier scenes.
- Scene transitions use shared visual elements: leaves become stars, stars become particles, a road becomes a shoreline, and night becomes sunrise.
- Interactive objects provide small reactions but never block progress.
- Animation remains calm and readable; it must not resemble a game or demand quick input.
- `prefers-reduced-motion` replaces large transitions and looping movement with short fades.
- Keyboard controls support Arrow Up, Arrow Down, Page Up, Page Down, Space, and Enter.

## Technical Architecture

The project will use semantic HTML, modular CSS, and vanilla JavaScript, with no runtime dependencies. Code will be divided by responsibility:

- Document markup defines the seven scenes, accessible labels, controls, and fallback reading order.
- Styles define the palette, typography, responsive layout, illustrations, transitions, particles, and reduced-motion behavior.
- JavaScript manages scene state, navigation input, progress, small interactions, and pointer/touch effects.
- Lightweight SVG and CSS illustrations provide most visual elements. A generated storybook backdrop may be used only if it materially improves the result and is optimized for mobile delivery.

The current scene is stored locally so an accidental refresh returns Saara to the same point. The complete message remains available without JavaScript as a vertically readable page.

## Accessibility and Resilience

- Text and controls must meet readable contrast against the dark palette.
- Touch targets must be at least 44 by 44 CSS pixels.
- Navigation and interactive keepsakes receive clear accessible names.
- Decorative effects are hidden from assistive technology.
- Focus is moved to the active scene heading after navigation without causing visible scrolling.
- Content remains usable if custom fonts, generated artwork, local storage, or animation support is unavailable.

## Responsive Behavior

The primary layout targets portrait phones from 320 pixels wide upward. Typography and scene spacing use fluid sizing. Important copy remains above mobile browser controls and respects safe-area insets. Tablet and desktop views retain the portrait story composition in a centered frame while allowing atmospheric artwork to extend outward.

## Verification

Verification covers:

- All seven scenes and their required memories.
- Forward, backward, progress-trail, keyboard, and swipe navigation.
- Refresh progress restoration and replay behavior.
- Phone widths at 320, 375, 390, and 430 pixels.
- Reduced-motion rendering.
- JavaScript-disabled reading order.
- No horizontal overflow, clipped primary controls, missing focus states, or console errors.
- Static serving without a backend or build step.

## Out of Scope

- User accounts, server storage, analytics, or form submissions.
- Background music or audio playback.
- Realistic likenesses of Saara or Pasii without reference images.
- Result tracking or any implication that affection depends on exam performance.
