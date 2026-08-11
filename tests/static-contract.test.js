import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const css = await readFile(new URL('../styles.css', import.meta.url), 'utf8');
const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');

test('contains the complete seven-scene journey', () => {
  assert.equal((html.match(/data-scene="[0-6]"/g) ?? []).length, 7);
  for (const phrase of ['Geography', 'Logic', 'Chemistry', 'Sinharaja', 'Moratuwa University', 'PickMe', 'three A’s']) {
    assert.match(html, new RegExp(phrase));
  }
});

test('provides navigation and accessible scene headings', () => {
  assert.match(html, /id="progress"/);
  assert.match(html, /id="previous-scene"/);
  assert.equal((html.match(/<h2[^>]*tabindex="-1"/g) ?? []).length, 7);
});

test('loads the story stylesheet and module controller', () => {
  assert.match(
    html,
    /<link\b(?=[^>]*\brel=["']stylesheet["'])(?=[^>]*\bhref=["'](?:\.\/)?styles\.css["'])[^>]*>/,
  );
  assert.match(
    html,
    /<script\b(?=[^>]*\btype=["']module["'])(?=[^>]*\bsrc=["'](?:\.\/)?app\.js["'])[^>]*><\/script>/,
  );
});

test('keeps the no-JavaScript story in semantic scene order and opts into enhancement at runtime', () => {
  const sceneOrder = [...html.matchAll(/<section\s+data-scene="([0-6])"/g)]
    .map((match) => Number(match[1]));

  assert.deepEqual(sceneOrder, [0, 1, 2, 3, 4, 5, 6]);
  assert.doesNotMatch(html, /<html\b[^>]*\bdata-ready=/);
  assert.match(css, /html\[data-ready="true"\] \[data-scene\]\s*\{/);
  assert.match(app, /root\.dataset\.ready\s*=\s*['"]true['"]/);
});

test('styles touch targets, focus, safe areas, and reduced motion accessibly', () => {
  assert.match(css, /env\(safe-area-inset-bottom\)/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /min-(?:height|block-size):\s*44px/);
  assert.match(css, /min-(?:width|inline-size):\s*44px/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
});

test('bounds the enhanced phone layout and reserves scrollable space for fixed chrome', () => {
  assert.match(css, /\*,\s*\n\*::before,\s*\n\*::after\s*\{[^}]*box-sizing:\s*border-box/s);
  assert.match(css, /html\s*\{[^}]*min-width:\s*20rem/s);
  assert.match(css, /body\s*\{[^}]*min-width:\s*20rem[^}]*overflow-x:\s*hidden/s);
  assert.match(
    css,
    /html\[data-ready="true"\] \[data-scene\]\s*\{[^}]*width:\s*100%[^}]*max-width:\s*var\(--frame-width\)[^}]*padding:[^;]*var\(--header-safe-height\)[^;]*var\(--footer-height\)[^}]*overflow-x:\s*hidden[^}]*overflow-y:\s*auto/s,
  );
  assert.match(css, /@media\s*\(max-width:\s*30rem\)\s*\{[^}]*--header-height:\s*7rem[^}]*--footer-height:\s*5\.55rem/s);
});

test('shares a top-safe header reserve across fallback and enhanced chrome', () => {
  assert.match(css, /--safe-area-top:\s*env\(safe-area-inset-top,\s*0px\)/);
  assert.match(css, /--header-safe-height:\s*calc\(var\(--header-height\) \+ var\(--safe-area-top\)\)/);
  assert.match(css, /\.skip-link\s*\{[^}]*top:\s*calc\([^;]*var\(--safe-area-top\)/s);
  assert.match(css, /(?:^|\n)\.site-header\s*\{[^}]*padding-block-start:\s*calc\([^;]*var\(--safe-area-top\)/s);
  assert.match(css, /html\[data-ready="true"\] \.site-header\s*\{[^}]*height:\s*var\(--header-safe-height\)[^}]*padding-block-start:\s*calc\([^;]*var\(--safe-area-top\)/s);
  assert.match(css, /html\[data-ready="true"\] \[data-scene\]\s*\{[^}]*padding:[^;]*var\(--header-safe-height\)/s);
});

test('provides the browser interaction controller contract', () => {
  assert.match(
    app,
    /import\s*\{[^}]*\bclampScene\b[^}]*\bmoveScene\b[^}]*\bparseStoredScene\b[^}]*\}\s*from\s*['"]\.\/story-state\.js['"]/s,
  );
  assert.match(app, /saara-story-scene/);
  assert.match(app, /addEventListener\(['"]touchstart['"]/);
  assert.match(app, /addEventListener\(['"]touchend['"]/);
  assert.match(app, /addEventListener\(['"]keydown['"]/);
  assert.match(app, /matchMedia\(['"]\(prefers-reduced-motion:\s*reduce\)['"]\)/);
});

test('associates every interactive story detail with an accessible reveal panel', () => {
  const revealButtons = [
    ...html.matchAll(/<button\b[^>]*\bdata-(?:subject|future|keepsake)="[^"]+"[^>]*>/g),
  ].map((match) => match[0]);

  assert.equal(revealButtons.length, 13);
  revealButtons.forEach((button) => {
    const kind = button.match(/\bdata-(subject|future|keepsake)=/)?.[1];
    assert.match(button, new RegExp(`\\baria-controls="${kind}-reveal"`));
    assert.match(button, /\baria-expanded="false"/);
  });

  for (const id of ['subject-reveal', 'future-reveal', 'keepsake-reveal']) {
    const panel = html.match(
      new RegExp(`<p\\b(?=[^>]*\\bid="${id}")(?=[^>]*\\bdata-reveal-panel)(?=[^>]*\\brole="status")(?=[^>]*\\baria-live="polite")(?=[^>]*\\bdata-enhancement)[^>]*>`),
    )?.[0];
    assert.ok(panel);
    assert.doesNotMatch(
      panel,
      /\shidden(?:\s|>)/,
      `${id} must remain in the accessibility tree before its live text changes`,
    );
    assert.match(
      html,
      new RegExp(`data-${id.split('-')[0]}="[^"]+"[^>]*aria-controls="${id}"`),
    );
  }
});

test('provides direction-aware shared-element transition hooks and reduced-motion fades', () => {
  assert.match(
    html,
    /<div\b(?=[^>]*\bclass="[^"]*scene-transition[^"]*")(?=[^>]*\baria-hidden="true")[^>]*>/,
  );
  for (const name of [
    'leaves-to-stars',
    'stars-to-futures',
    'road-to-shoreline',
    'night-to-sunrise',
  ]) {
    assert.match(app, new RegExp(name));
    assert.match(css, new RegExp(`#story\\[data-transition="${name}"\\]`));
  }
  assert.match(css, /#story\[data-transition-direction="forward"\]/);
  assert.match(css, /#story\[data-transition-direction="backward"\]/);

  const reducedMotion = css.slice(
    css.indexOf('@media (prefers-reduced-motion: reduce)'),
    css.indexOf('@keyframes'),
  );
  assert.match(reducedMotion, /\.scene-transition\s*\{[^}]*display:\s*none/s);
  assert.match(reducedMotion, /transition:\s*opacity\s+\d{2,3}ms\s+linear/s);
});

test('hides enhancement-only controls until initialization without hiding the letter', () => {
  assert.match(
    html,
    /<nav\b(?=[^>]*\bid="progress")(?=[^>]*\bdata-enhancement)[^>]*>/,
  );
  assert.match(
    html,
    /<footer\b(?=[^>]*\bclass="story-navigation")(?=[^>]*\bdata-enhancement)[^>]*>/,
  );

  const nextAndReplay = [
    ...html.matchAll(/<button\b[^>]*\bdata-(?:next|replay)(?:\s|>)[^>]*>/g),
  ].map((match) => match[0]);
  assert.equal(nextAndReplay.length, 8);
  nextAndReplay.forEach((button) => assert.match(button, /\bdata-enhancement(?:\s|>)/));
  assert.equal((html.match(/class="(?:subject-stars|future-choices|keepsakes)"\s+data-enhancement/g) ?? []).length, 3);
  assert.match(
    css,
    /html:not\(\[data-ready="true"\]\) \[data-enhancement\]\s*\{[^}]*display:\s*none\s*!important/s,
  );

  assert.match(html, /<blockquote>[\s\S]*three A’s[\s\S]*<\/blockquote>/);
  assert.match(html, /strong hugs/);
  assert.match(html, /fall asleep on my lap/);
  assert.doesNotMatch(html, /spank/i);
});
