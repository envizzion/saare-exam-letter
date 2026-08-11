import { clampScene, moveScene, parseStoredScene } from './story-state.js';

const STORAGE_KEY = 'saara-story-scene';
const SWIPE_THRESHOLD = 48;
const SCROLL_EDGE_EPSILON = 1;
const ADJACENT_TRANSITIONS = {
  '0-1': 'leaves-to-stars',
  '1-2': 'stars-to-futures',
  '3-4': 'road-to-shoreline',
  '5-6': 'night-to-sunrise',
};
const SCENE_MELODIES = [
  [60, 64, 67, 72],
  [62, 67, 69, 74],
  [57, 60, 64, 69],
  [55, 59, 62, 67],
  [64, 67, 71, 76],
  [60, 65, 67, 72],
  [65, 69, 72, 77],
];
const REVEAL_DETAILS = {
  subject: {
    geography: 'Contour lines unfurl around Geography while a small compass turns toward tomorrow.',
    logic: 'Logic connects into a calm constellation, one clear line at a time.',
    chemistry: 'A delicate molecule begins to orbit for Chemistry—balanced, steady, and bright.',
  },
  future: {
    lecturer: 'A lecturer in a graceful saree shares what she knows with a room full of curious minds.',
    lawyer: 'A lawyer with a brilliant argument… until one emotional little moment makes her want to hug the other side. Objection, Saara—too soft-hearted! ♡',
    seller: 'A door-to-door seller who arrives with one thing and somehow convinces everyone they need five 😉',
    geologist: 'A geologist or environmental scientist who reads the stories hidden in rocks, rivers, forests, and every contour of the land.',
  },
  keepsake: {
    frock: 'Your flowing frocks turn ordinary days into little storybook moments.',
    anklet: 'Your anklets carry a soft little rhythm with every step.',
    snacks: 'Pizza Hut, KFC, and all our snack stops somehow taste better simply because they are shared with you.',
    books: 'Books beside us hold the calm of all those unhurried pages and conversations.',
    hugs: 'You may not love how tightly I hug you, but I honestly cannot help it—I always want to keep you close for one more second.',
    tease: 'And that spanking tease you never like? I am joking, Saara—your “no” is always a no. I will behave… probably with a mischievous smile.',
    lap: "The peaceful way you fall asleep on Pasii's lap is a memory held with tenderness.",
  },
};
const root = document.documentElement;
const story = document.querySelector('#story');
const scenes = [...document.querySelectorAll('[data-scene]')];
const progressControls = [...document.querySelectorAll('[data-progress]')];
const replayControls = [...document.querySelectorAll('[data-replay]')];
const musicToggle = document.querySelector('#music-toggle');
const revealControls = [
  ...document.querySelectorAll('[data-subject], [data-future], [data-keepsake]'),
];

let currentScene = 0;
let touchStart = null;
let pointerFrame = null;
let pointerPosition = null;
let reducedMotion = false;
let suppressSceneClick = false;
let audioContext = null;
let musicGain = null;
let musicTimer = null;
let melodyStep = 0;
let musicEnabled = false;

try {
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
} catch {
  // Motion preferences are an enhancement; navigation must remain available.
}

function readStoredScene() {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function storeScene(index) {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(index));
  } catch {
    // Storage can be unavailable in private modes or restrictive embeds.
  }
}

function noteFrequency(midiNote) {
  return 440 * (2 ** ((midiNote - 69) / 12));
}

function ensureAudio() {
  if (audioContext) return true;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return false;

  audioContext = new AudioContext();
  musicGain = audioContext.createGain();
  musicGain.gain.value = 0.28;
  musicGain.connect(audioContext.destination);
  return true;
}

function playTone(midiNote, delay = 0, duration = 1.8, volume = 0.16) {
  if (!audioContext || !musicGain || !musicEnabled) return;
  const start = audioContext.currentTime + delay;
  const oscillator = audioContext.createOscillator();
  const envelope = audioContext.createGain();

  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(noteFrequency(midiNote), start);
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(volume, start + 0.12);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(envelope);
  envelope.connect(musicGain);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.05);
}

function playSceneMelody(sceneIndex = currentScene, greeting = false) {
  if (!musicEnabled) return;
  const melody = SCENE_MELODIES[sceneIndex] || SCENE_MELODIES[0];
  if (greeting) {
    melodyStep = 0;
    playTone(melody[0] - 12, 0, 2.8, 0.1);
    playTone(melody[2], 0.14, 2.3, 0.11);
  }
  playTone(melody[melodyStep % melody.length], 0, 1.9, 0.14);
  if (melodyStep % 2 === 0) playTone(melody[(melodyStep + 2) % melody.length] - 12, 0.08, 2.5, 0.075);
  melodyStep += 1;
}

async function toggleMusic() {
  if (!ensureAudio()) return;
  if (audioContext.state === 'suspended') await audioContext.resume();
  musicEnabled = !musicEnabled;
  musicToggle?.setAttribute('aria-pressed', String(musicEnabled));
  musicToggle?.setAttribute('aria-label', musicEnabled ? 'Mute the story music' : 'Play the story music');
  musicToggle?.classList.toggle('is-playing', musicEnabled);

  if (musicEnabled) {
    musicGain.gain.cancelScheduledValues(audioContext.currentTime);
    musicGain.gain.setTargetAtTime(0.28, audioContext.currentTime, 0.08);
    const label = musicToggle?.querySelector('.music-toggle__label');
    if (label) label.textContent = 'Playing';
    playSceneMelody(currentScene, true);
    musicTimer = window.setInterval(() => playSceneMelody(currentScene), 1250);
  } else {
    window.clearInterval(musicTimer);
    musicTimer = null;
    const label = musicToggle?.querySelector('.music-toggle__label');
    if (label) label.textContent = 'Music';
    musicGain.gain.cancelScheduledValues(audioContext.currentTime);
    musicGain.gain.setTargetAtTime(0.0001, audioContext.currentTime, 0.12);
    window.setTimeout(() => {
      if (musicGain && !musicEnabled) musicGain.gain.value = 0.28;
    }, 400);
  }
}

function startDefaultMusic(event) {
  if (musicEnabled || event.target?.closest?.('#music-toggle')) return;
  toggleMusic();
}

function focusSceneHeading(scene) {
  const heading = scene?.querySelector('h2[tabindex="-1"]');
  if (!heading) return;

  try {
    heading.focus({ preventScroll: true });
  } catch {
    heading.focus();
  }
}

function updateProgress(index) {
  progressControls.forEach((control) => {
    const target = Number(control.dataset.progress);
    const isCurrent = target === index;
    const isComplete = target < index;

    if (isCurrent) {
      control.setAttribute('aria-current', 'step');
    } else {
      control.removeAttribute('aria-current');
    }

    control.setAttribute('aria-pressed', String(isComplete));
    control.disabled = target > index;
  });

}

function updateTransition(previousScene, nextScene, initial) {
  scenes.forEach((scene) => { delete scene.dataset.transitionState; });

  if (initial || previousScene === nextScene) {
    story.dataset.transition = 'none';
    story.dataset.transitionDirection = 'none';
    story.dataset.transitionAdjacent = 'false';
    story.dataset.transitionPair = `${nextScene}-${nextScene}`;
    return;
  }

  const isAdjacent = Math.abs(nextScene - previousScene) === 1;
  const normalizedPair = `${Math.min(previousScene, nextScene)}-${Math.max(previousScene, nextScene)}`;
  story.dataset.transition = isAdjacent
    ? ADJACENT_TRANSITIONS[normalizedPair] ?? 'scene-shift'
    : 'scene-shift';
  story.dataset.transitionDirection = nextScene > previousScene ? 'forward' : 'backward';
  story.dataset.transitionAdjacent = String(isAdjacent);
  story.dataset.transitionPair = `${previousScene}-${nextScene}`;
  scenes[previousScene].dataset.transitionState = 'exit';
  scenes[nextScene].dataset.transitionState = 'enter';
}

export function showScene(index, { focus = true, initial = false } = {}) {
  if (scenes.length === 0) return 0;

  const previousScene = currentScene;
  currentScene = clampScene(index, scenes.length);
  updateTransition(previousScene, currentScene, initial);

  const activeScene = scenes[currentScene];
  activeScene.dataset.active = 'true';
  activeScene.classList.toggle('is-active', true);
  activeScene.removeAttribute('inert');
  activeScene.setAttribute('aria-hidden', 'false');

  if (!initial && focus) {
    activeScene.scrollTop = 0;
    focusSceneHeading(activeScene);
  }

  scenes.forEach((scene, sceneIndex) => {
    if (sceneIndex === currentScene) return;
    scene.dataset.active = 'false';
    scene.classList.toggle('is-active', false);
    scene.setAttribute('inert', '');
    scene.setAttribute('aria-hidden', 'true');
  });

  updateProgress(currentScene);
  storeScene(currentScene);
  if (!initial && musicEnabled) playSceneMelody(currentScene, true);
  return currentScene;
}

function moveBy(direction) {
  const nextScene = moveScene(currentScene, direction, scenes.length);
  if (nextScene === currentScene) return currentScene;
  return showScene(nextScene);
}

function isInteractiveTarget(target) {
  return Boolean(
    target?.closest?.(
      'a, button, input, select, textarea, summary, [contenteditable], [role="button"], [role="link"]',
    ),
  );
}

function scrollBoundaryState(scene = scenes[currentScene]) {
  if (!scene) return { atBottom: false, atTop: false };

  const scrollTop = Number(scene.scrollTop) || 0;
  const scrollHeight = Number(scene.scrollHeight) || 0;
  const clientHeight = Number(scene.clientHeight) || 0;
  const maxScrollTop = Math.max(0, scrollHeight - clientHeight);

  return {
    atBottom: maxScrollTop - scrollTop <= SCROLL_EDGE_EPSILON,
    atTop: scrollTop <= SCROLL_EDGE_EPSILON,
  };
}

function handleKeydown(event) {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
  if (isInteractiveTarget(event.target)) return;

  const previousKeys = new Set(['ArrowUp', 'PageUp']);
  const nextKeys = new Set(['ArrowDown', 'PageDown', ' ', 'Spacebar', 'Enter']);
  let direction = 0;

  if (previousKeys.has(event.key)) direction = -1;
  if (nextKeys.has(event.key)) direction = 1;
  if (direction === 0) return;

  event.preventDefault();
  moveBy(direction);
}

function firstTouch(event, collectionName) {
  return event[collectionName]?.[0] ?? null;
}

function createTapSparkles(x, y) {
  if (reducedMotion || !document.body) return;

  const offsets = [
    [-18, -20],
    [4, -28],
    [20, -10],
  ];

  offsets.forEach(([offsetX, offsetY], index) => {
    const sparkle = document.createElement('span');
    sparkle.className = 'tap-sparkle';
    sparkle.textContent = '✦';
    sparkle.setAttribute('aria-hidden', 'true');
    Object.assign(sparkle.style, {
      color: '#f3d58a',
      fontSize: `${0.65 + index * 0.1}rem`,
      left: `${x}px`,
      opacity: '0.95',
      pointerEvents: 'none',
      position: 'fixed',
      top: `${y}px`,
      transform: 'translate(-50%, -50%) scale(0.45)',
      transition: 'opacity 560ms ease, transform 560ms ease',
      zIndex: '30',
    });
    document.body.append(sparkle);

    requestFrame(() => {
      sparkle.style.opacity = '0';
      sparkle.style.transform = `translate(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px)) scale(1.2)`;
    });

    window.setTimeout(() => sparkle.remove(), 650);
  });
}

function handleTouchStart(event) {
  const touch = firstTouch(event, 'touches');
  if (!touch) return;
  const boundary = scrollBoundaryState();

  touchStart = {
    ...boundary,
    x: touch.clientX,
    y: touch.clientY,
    interactive: isInteractiveTarget(event.target),
  };
}

function handleTouchEnd(event) {
  const touch = firstTouch(event, 'changedTouches');
  if (!touch) {
    touchStart = null;
    return;
  }

  if (!touchStart || touchStart.interactive) {
    touchStart = null;
    createTapSparkles(touch.clientX, touch.clientY);
    return;
  }

  const gesture = touchStart;
  const deltaX = touch.clientX - gesture.x;
  const deltaY = touch.clientY - gesture.y;
  touchStart = null;

  if (Math.abs(deltaY) <= SWIPE_THRESHOLD || Math.abs(deltaY) <= Math.abs(deltaX)) {
    createTapSparkles(touch.clientX, touch.clientY);
    return;
  }

  const direction = deltaY < 0 ? 1 : -1;
  const beganAtRequiredBoundary = direction > 0 ? gesture.atBottom : gesture.atTop;
  if (beganAtRequiredBoundary) {
    suppressSceneClick = true;
    window.setTimeout(() => { suppressSceneClick = false; }, 400);
    moveBy(direction);
  }
}

async function handleStoryClick(event) {
  if (suppressSceneClick || isInteractiveTarget(event.target)) return;
  if (!musicEnabled) await toggleMusic();
  moveBy(1);
}

function requestFrame(callback) {
  if (typeof window.requestAnimationFrame === 'function') {
    return window.requestAnimationFrame(callback);
  }
  return window.setTimeout(callback, 16);
}

function handlePointerMove(event) {
  if (reducedMotion) return;

  pointerPosition = { x: event.clientX, y: event.clientY };
  if (pointerFrame !== null) return;

  pointerFrame = requestFrame(() => {
    pointerFrame = null;
    if (!pointerPosition) return;
    root.style.setProperty('--pointer-x', `${pointerPosition.x}px`);
    root.style.setProperty('--pointer-y', `${pointerPosition.y}px`);
  });
}

function revealDescriptor(control) {
  for (const kind of ['subject', 'future', 'keepsake']) {
    const key = control.dataset[kind];
    const text = REVEAL_DETAILS[kind][key];
    if (key && text) return { key, kind, text };
  }
  return null;
}

function toggleReveal(control) {
  const descriptor = revealDescriptor(control);
  const panelId = control.getAttribute('aria-controls');
  const panel = panelId ? document.getElementById(panelId) : null;
  if (!descriptor || !panel) return;
  const scene = control.closest('[data-scene]');
  const keepsakeArt = scene ? [...scene.querySelectorAll('[data-keepsake-art]')] : [];

  const willExpand = control.getAttribute('aria-expanded') !== 'true';
  revealControls.forEach((candidate) => {
    if (candidate.getAttribute('aria-controls') === panelId) {
      candidate.setAttribute('aria-expanded', 'false');
    }
  });

  if (!willExpand) {
    panel.textContent = '';
    delete panel.dataset.revealKey;
    delete control.closest('[data-scene]')?.dataset.revealEffect;
    keepsakeArt.forEach((art) => {
      art.hidden = true;
      art.classList.remove('is-visible');
    });
    return;
  }

  control.setAttribute('aria-expanded', 'true');
  panel.dataset.revealKey = `${descriptor.kind}:${descriptor.key}`;
  panel.textContent = descriptor.text;
  if (scene) scene.dataset.revealEffect = descriptor.key;
  keepsakeArt.forEach((art) => {
    const isMatch = descriptor.kind === 'keepsake' && art.dataset.keepsakeArt === descriptor.key;
    art.hidden = !isMatch;
    art.classList.toggle('is-visible', isMatch);
  });
}

function wireControls() {
  musicToggle?.addEventListener('click', toggleMusic);
  replayControls.forEach((control) => {
    control.addEventListener('click', () => showScene(0));
  });
  progressControls.forEach((control) => {
    control.addEventListener('click', () => {
      const target = clampScene(Number(control.dataset.progress), scenes.length);
      if (target <= currentScene) showScene(target);
    });
  });
  revealControls.forEach((control) => {
    control.addEventListener('click', () => toggleReveal(control));
  });
}

function initialize() {
  if (!story || scenes.length === 0) return;

  wireControls();
  document.addEventListener('pointerdown', startDefaultMusic, { capture: true, once: true });
  document.addEventListener('keydown', startDefaultMusic, { capture: true, once: true });
  document.addEventListener('keydown', handleKeydown);
  story.addEventListener('touchstart', handleTouchStart, { passive: true });
  story.addEventListener('touchend', handleTouchEnd, { passive: true });
  story.addEventListener('click', handleStoryClick);
  document.addEventListener('pointermove', handlePointerMove, { passive: true });

  const restoredScene = parseStoredScene(readStoredScene(), scenes.length);
  showScene(restoredScene, { focus: false, initial: true });
  root.dataset.ready = 'true';
}

initialize();
