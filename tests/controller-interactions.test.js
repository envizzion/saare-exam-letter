import test, { after } from 'node:test';
import assert from 'node:assert/strict';

function createEventTarget({ dataset = {}, interactive = false } = {}) {
  const attributes = new Map();
  const listeners = new Map();

  return {
    attributes,
    classList: {
      values: new Set(),
      toggle(name, force) {
        if (force) this.values.add(name);
        else this.values.delete(name);
      },
    },
    dataset: { ...dataset },
    disabled: false,
    hidden: false,
    style: {},
    textContent: '',
    addEventListener(type, listener) { listeners.set(type, listener); },
    closest() { return interactive ? this : null; },
    dispatch(type, event = {}) {
      if (type === 'click' && this.disabled) return;
      listeners.get(type)?.({ target: this, ...event });
    },
    getAttribute(name) { return attributes.get(name) ?? null; },
    removeAttribute(name) { attributes.delete(name); },
    setAttribute(name, value) { attributes.set(name, String(value)); },
  };
}

function createScene({
  clientHeight = 640,
  index = -1,
  mutationLog = null,
  scrollHeight = 640,
  scrollTop = 0,
} = {}) {
  const scene = createEventTarget();
  const setAttribute = scene.setAttribute.bind(scene);
  const removeAttribute = scene.removeAttribute.bind(scene);
  const heading = {
    focusCalls: [],
    scrollTopsAtFocus: [],
    focus(options) {
      this.focusCalls.push(options);
      this.scrollTopsAtFocus.push(scene.scrollTop);
      mutationLog?.push(`scene:${index}:focus`);
    },
  };

  scene.setAttribute = (name, value) => {
    mutationLog?.push(`scene:${index}:set:${name}:${value}`);
    setAttribute(name, value);
  };
  scene.removeAttribute = (name) => {
    mutationLog?.push(`scene:${index}:remove:${name}`);
    removeAttribute(name);
  };
  Object.assign(scene, { clientHeight, scrollHeight, scrollTop });
  scene.heading = heading;
  scene.querySelector = (selector) => selector === 'h2[tabindex="-1"]' ? heading : null;
  return scene;
}

const revealExpectations = [
  { kind: 'subject', key: 'geography', panel: 'subject-reveal', text: /contour lines.*compass/i },
  { kind: 'subject', key: 'logic', panel: 'subject-reveal', text: /calm constellation/i },
  { kind: 'subject', key: 'chemistry', panel: 'subject-reveal', text: /molecule.*orbit/i },
  { kind: 'future', key: 'lecturer', panel: 'future-reveal', text: /lecturer.*saree/i },
  { kind: 'future', key: 'explorer', panel: 'future-reveal', text: /Sinharaja canopy/i },
  { kind: 'future', key: 'designer', panel: 'future-reveal', text: /room.*welcoming/i },
  { kind: 'future', key: 'reader', panel: 'future-reveal', text: /books.*quiet/i },
  { kind: 'keepsake', key: 'frock', panel: 'keepsake-reveal', text: /flowing frocks/i },
  { kind: 'keepsake', key: 'anklet', panel: 'keepsake-reveal', text: /silver anklet/i },
  { kind: 'keepsake', key: 'snacks', panel: 'keepsake-reveal', text: /shared snacks/i },
  { kind: 'keepsake', key: 'books', panel: 'keepsake-reveal', text: /books/i },
  { kind: 'keepsake', key: 'hugs', panel: 'keepsake-reveal', text: /strong hugs/i },
  { kind: 'keepsake', key: 'lap', panel: 'keepsake-reveal', text: /sleep.*Pasii's lap/i },
];

function createHarness({ reducedMotion = false, sceneMetrics = {}, storedScene = null } = {}) {
  const mutationLog = [];
  const scenes = Array.from(
    { length: 7 },
    (_, index) => createScene({ ...sceneMetrics[index], index, mutationLog }),
  );
  const story = createEventTarget();
  const progressControls = Array.from(
    { length: 7 },
    (_, index) => createEventTarget({ dataset: { progress: String(index) }, interactive: true }),
  );
  const nextControls = [createEventTarget({ interactive: true }), createEventTarget({ interactive: true })];
  const previousControl = createEventTarget({ interactive: true });
  const replayControls = [createEventTarget({ interactive: true })];
  const revealPanels = new Map([
    ['subject-reveal', createEventTarget()],
    ['future-reveal', createEventTarget()],
    ['keepsake-reveal', createEventTarget()],
  ]);
  const revealControls = revealExpectations.map(({ kind, key, panel }) => {
    const control = createEventTarget({ dataset: { [kind]: key }, interactive: true });
    control.setAttribute('aria-controls', panel);
    control.setAttribute('aria-expanded', 'false');
    return control;
  });
  const documentListeners = new Map();
  const body = { children: [], append(node) { this.children.push(node); } };
  const timers = [];
  const properties = new Map();
  const storage = new Map();
  const root = {
    dataset: {},
    style: {
      setProperty(name, value) { properties.set(name, value); },
    },
  };

  if (storedScene !== null) storage.set('saara-story-scene', storedScene);

  const document = {
    body,
    documentElement: root,
    addEventListener(type, listener) { documentListeners.set(type, listener); },
    createElement() {
      const attributes = new Map();
      const node = {
        attributes,
        className: '',
        style: {},
        textContent: '',
        remove() {
          const index = body.children.indexOf(node);
          if (index >= 0) body.children.splice(index, 1);
        },
        getAttribute(name) { return attributes.get(name) ?? null; },
        setAttribute(name, value) { attributes.set(name, String(value)); },
      };
      return node;
    },
    getElementById(id) { return revealPanels.get(id) ?? null; },
    querySelector(selector) {
      if (selector === '#story') return story;
      if (selector === '#previous-scene') return previousControl;
      return null;
    },
    querySelectorAll(selector) {
      if (selector === '[data-scene]') return scenes;
      if (selector === '[data-progress]') return progressControls;
      if (selector === '[data-next]') return nextControls;
      if (selector === '[data-replay]') return replayControls;
      if (selector === '[data-subject], [data-future], [data-keepsake]') return revealControls;
      return [];
    },
  };

  const window = {
    localStorage: {
      getItem(key) { return storage.get(key) ?? null; },
      setItem(key, value) { storage.set(key, value); },
    },
    matchMedia(query) {
      assert.equal(query, '(prefers-reduced-motion: reduce)');
      return { matches: reducedMotion };
    },
    requestAnimationFrame(callback) {
      callback();
      return 1;
    },
    setTimeout(callback) {
      timers.push(callback);
      return timers.length;
    },
  };

  return {
    body,
    document,
    mutationLog,
    nextControls,
    previousControl,
    progressControls,
    properties,
    replayControls,
    revealControls,
    revealPanels,
    root,
    scenes,
    storage,
    story,
    timers,
    window,
    activeScene() {
      return scenes.findIndex((scene) => scene.getAttribute('aria-hidden') === 'false');
    },
    dispatchDocument(type, event) { documentListeners.get(type)?.(event); },
    flushTimers() {
      while (timers.length > 0) timers.shift()();
    },
    install() {
      globalThis.document = document;
      globalThis.window = window;
    },
  };
}

async function loadController(harness, token) {
  harness.install();
  await import(`../app.js?${token}`);
  return harness;
}

function keyEvent(key, target = { closest() { return null; } }) {
  return {
    altKey: false,
    ctrlKey: false,
    defaultPrevented: false,
    key,
    metaKey: false,
    target,
    preventDefault() { this.defaultPrevented = true; },
  };
}

function touch(target, start, end) {
  return {
    start: { target, touches: [{ clientX: start.x, clientY: start.y }] },
    end: { changedTouches: [{ clientX: end.x, clientY: end.y }] },
  };
}

const originalDocument = globalThis.document;
const originalWindow = globalThis.window;
const standard = await loadController(
  createHarness({ storedScene: '3' }),
  'standard-controller-interactions',
);
const motionReduced = await loadController(
  createHarness({ reducedMotion: true }),
  'reduced-controller-interactions',
);
const scrollBoundaries = await loadController(
  createHarness({ storedScene: '3' }),
  'scroll-boundary-controller-interactions',
);
const restoredScrolled = await loadController(
  createHarness({
    sceneMetrics: { 3: { clientHeight: 400, scrollHeight: 900, scrollTop: 137 } },
    storedScene: '3',
  }),
  'restored-scroll-controller-interactions',
);
const transitions = await loadController(
  createHarness(),
  'transition-controller-interactions',
);
const focusOrdering = await loadController(
  createHarness({ storedScene: '3' }),
  'focus-order-controller-interactions',
);

after(() => {
  globalThis.document = originalDocument;
  globalThis.window = originalWindow;
});

test('restores scene four and initializes enhanced accessibility state without moving focus', () => {
  standard.install();

  assert.equal(standard.activeScene(), 3);
  assert.equal(standard.root.dataset.ready, 'true');
  assert.equal(standard.progressControls[3].getAttribute('aria-current'), 'step');
  assert.equal(standard.progressControls[2].getAttribute('aria-pressed'), 'true');
  assert.equal(standard.progressControls[4].disabled, true);
  assert.equal(standard.previousControl.disabled, false);
  assert.equal(standard.scenes[3].heading.focusCalls.length, 0);
});

test('next, previous, completed progress, and replay controls navigate and persist', () => {
  standard.install();
  standard.replayControls[0].dispatch('click');
  standard.nextControls[0].dispatch('click');
  assert.equal(standard.activeScene(), 1);

  standard.previousControl.dispatch('click');
  assert.equal(standard.activeScene(), 0);

  for (let index = 0; index < 5; index += 1) standard.nextControls[0].dispatch('click');
  standard.progressControls[2].dispatch('click');
  assert.equal(standard.activeScene(), 2);
  assert.equal(standard.storage.get('saara-story-scene'), '2');

  standard.progressControls[6].dispatch('click');
  assert.equal(standard.activeScene(), 2);

  standard.replayControls[0].dispatch('click');
  assert.equal(standard.activeScene(), 0);
  assert.deepEqual(standard.scenes[0].heading.focusCalls.at(-1), { preventScroll: true });
});

test('all documented keyboard keys navigate while interactive targets are ignored', () => {
  standard.install();
  standard.replayControls[0].dispatch('click');

  for (const key of ['ArrowDown', 'PageDown', ' ', 'Spacebar', 'Enter']) {
    const event = keyEvent(key);
    standard.dispatchDocument('keydown', event);
    assert.equal(event.defaultPrevented, true);
  }
  assert.equal(standard.activeScene(), 5);

  for (const key of ['ArrowUp', 'PageUp']) {
    standard.dispatchDocument('keydown', keyEvent(key));
  }
  assert.equal(standard.activeScene(), 3);

  standard.dispatchDocument('keydown', keyEvent('Enter', standard.nextControls[0]));
  assert.equal(standard.activeScene(), 3);
});

test('every subject, future, and keepsake reveals distinct associated content', () => {
  standard.install();

  for (const expectation of revealExpectations) {
    const control = standard.revealControls.find(
      (candidate) => candidate.dataset[expectation.kind] === expectation.key,
    );
    const panel = standard.revealPanels.get(expectation.panel);

    control.dispatch('click');
    assert.equal(control.getAttribute('aria-expanded'), 'true');
    assert.equal(panel.hidden, false);
    assert.equal(panel.dataset.revealKey, `${expectation.kind}:${expectation.key}`);
    assert.match(panel.textContent, expectation.text);

    control.dispatch('click');
    assert.equal(control.getAttribute('aria-expanded'), 'false');
    assert.equal(panel.hidden, false);
    assert.equal(panel.textContent, '');
  }
});

test('pointer and tap effects update, render, and clean up', () => {
  standard.install();
  standard.dispatchDocument('pointermove', { clientX: 81, clientY: 144 });
  assert.equal(standard.properties.get('--pointer-x'), '81px');
  assert.equal(standard.properties.get('--pointer-y'), '144px');

  const target = { closest() { return null; } };
  const tap = touch(target, { x: 90, y: 120 }, { x: 92, y: 119 });
  standard.story.dispatch('touchstart', tap.start);
  standard.story.dispatch('touchend', tap.end);
  assert.equal(standard.body.children.length, 3);
  assert.equal(standard.body.children.every((node) => node.getAttribute('aria-hidden') === 'true'), true);

  standard.flushTimers();
  assert.equal(standard.body.children.length, 0);
});

test('a qualifying swipe navigates without creating tap sparkles', () => {
  standard.install();
  standard.replayControls[0].dispatch('click');
  const target = { closest() { return null; } };
  const swipe = touch(target, { x: 120, y: 180 }, { x: 122, y: 100 });

  standard.story.dispatch('touchstart', swipe.start);
  standard.story.dispatch('touchend', swipe.end);

  assert.equal(standard.activeScene(), 1);
  assert.equal(standard.body.children.length, 0);
});

test('vertical swipes navigate only at the matching scroll boundary', () => {
  scrollBoundaries.install();
  const target = { closest() { return null; } };
  const cases = [
    { direction: 'up', position: 'top', scrollTop: 0, expected: 3 },
    { direction: 'down', position: 'top epsilon', scrollTop: 0.75, expected: 2 },
    { direction: 'up', position: 'middle', scrollTop: 280, expected: 3 },
    { direction: 'down', position: 'middle', scrollTop: 280, expected: 3 },
    { direction: 'up', position: 'bottom epsilon', scrollTop: 599.25, expected: 4 },
    { direction: 'down', position: 'bottom', scrollTop: 600, expected: 3 },
  ];

  for (const { direction, position, scrollTop, expected } of cases) {
    scrollBoundaries.replayControls[0].dispatch('click');
    for (let index = 0; index < 3; index += 1) {
      scrollBoundaries.nextControls[0].dispatch('click');
    }

    Object.assign(scrollBoundaries.scenes[3], {
      clientHeight: 400,
      scrollHeight: 1000,
      scrollTop,
    });
    const swipe = direction === 'up'
      ? touch(target, { x: 120, y: 180 }, { x: 122, y: 100 })
      : touch(target, { x: 120, y: 100 }, { x: 122, y: 180 });

    scrollBoundaries.story.dispatch('touchstart', swipe.start);
    scrollBoundaries.story.dispatch('touchend', swipe.end);

    assert.equal(
      scrollBoundaries.activeScene(),
      expected,
      `${direction} swipe at ${position}`,
    );
    assert.equal(scrollBoundaries.body.children.length, 0);
  }
});

test('a swipe that reaches an edge during native scrolling waits for the next gesture', () => {
  scrollBoundaries.install();
  const target = { closest() { return null; } };
  scrollBoundaries.replayControls[0].dispatch('click');
  for (let index = 0; index < 3; index += 1) {
    scrollBoundaries.nextControls[0].dispatch('click');
  }
  Object.assign(scrollBoundaries.scenes[3], {
    clientHeight: 400,
    scrollHeight: 1000,
    scrollTop: 480,
  });
  const reachingBottom = touch(target, { x: 120, y: 180 }, { x: 122, y: 100 });

  scrollBoundaries.story.dispatch('touchstart', reachingBottom.start);
  scrollBoundaries.scenes[3].scrollTop = 600;
  scrollBoundaries.story.dispatch('touchend', reachingBottom.end);
  assert.equal(scrollBoundaries.activeScene(), 3);

  const startingAtBottom = touch(target, { x: 120, y: 180 }, { x: 122, y: 100 });
  scrollBoundaries.story.dispatch('touchstart', startingAtBottom.start);
  scrollBoundaries.story.dispatch('touchend', startingAtBottom.end);
  assert.equal(scrollBoundaries.activeScene(), 4);
});

test('focused revisits reset scene scrolling while initial restoration preserves it', () => {
  restoredScrolled.install();

  assert.equal(restoredScrolled.activeScene(), 3);
  assert.equal(restoredScrolled.scenes[3].scrollTop, 137);
  assert.equal(restoredScrolled.scenes[3].heading.focusCalls.length, 0);

  restoredScrolled.nextControls[0].dispatch('click');
  restoredScrolled.previousControl.dispatch('click');

  assert.equal(restoredScrolled.scenes[3].scrollTop, 0);
  assert.equal(restoredScrolled.scenes[3].heading.scrollTopsAtFocus.at(-1), 0);
  assert.deepEqual(
    restoredScrolled.scenes[3].heading.focusCalls.at(-1),
    { preventScroll: true },
  );
});

test('focus moves to the destination before the outgoing scene is made inert and hidden', () => {
  focusOrdering.install();
  focusOrdering.mutationLog.length = 0;

  focusOrdering.nextControls[0].dispatch('click');

  const focusIndex = focusOrdering.mutationLog.indexOf('scene:4:focus');
  const inertIndex = focusOrdering.mutationLog.indexOf('scene:3:set:inert:');
  const hiddenIndex = focusOrdering.mutationLog.indexOf('scene:3:set:aria-hidden:true');
  assert.notEqual(focusIndex, -1);
  assert.ok(focusIndex < inertIndex, focusOrdering.mutationLog.join('\n'));
  assert.ok(inertIndex < hiddenIndex, focusOrdering.mutationLog.join('\n'));
});

test('scene navigation exposes direction, adjacency, and differentiated transition state', () => {
  transitions.install();
  const expectedTransitions = [
    'leaves-to-stars',
    'stars-to-futures',
    'scene-shift',
    'road-to-shoreline',
    'scene-shift',
    'night-to-sunrise',
  ];

  expectedTransitions.forEach((transition, from) => {
    transitions.nextControls[0].dispatch('click');
    assert.equal(transitions.story.dataset.transitionDirection, 'forward');
    assert.equal(transitions.story.dataset.transitionAdjacent, 'true');
    assert.equal(transitions.story.dataset.transitionPair, `${from}-${from + 1}`);
    assert.equal(transitions.story.dataset.transition, transition);
    assert.equal(transitions.scenes[from].dataset.transitionState, 'exit');
    assert.equal(transitions.scenes[from + 1].dataset.transitionState, 'enter');
  });

  transitions.previousControl.dispatch('click');
  assert.equal(transitions.story.dataset.transitionDirection, 'backward');
  assert.equal(transitions.story.dataset.transitionPair, '6-5');
  assert.equal(transitions.story.dataset.transition, 'night-to-sunrise');
});

test('reduced motion suppresses cursor and tap effects without blocking navigation', () => {
  motionReduced.install();
  motionReduced.dispatchDocument('pointermove', { clientX: 81, clientY: 144 });
  assert.equal(motionReduced.properties.size, 0);

  const target = { closest() { return null; } };
  const tap = touch(target, { x: 90, y: 120 }, { x: 92, y: 119 });
  motionReduced.story.dispatch('touchstart', tap.start);
  motionReduced.story.dispatch('touchend', tap.end);
  assert.equal(motionReduced.body.children.length, 0);

  motionReduced.nextControls[0].dispatch('click');
  assert.equal(motionReduced.activeScene(), 1);
});
