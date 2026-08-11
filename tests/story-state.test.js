import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampScene,
  moveScene,
  parseStoredScene,
} from '../story-state.js';

const SCENE_COUNT = 7;

test('clampScene clamps indexes below and above the scene range', () => {
  assert.equal(clampScene(-3, SCENE_COUNT), 0);
  assert.equal(clampScene(22, SCENE_COUNT), SCENE_COUNT - 1);
});

test('moveScene advances and retreats one scene', () => {
  assert.equal(moveScene(2, 1, SCENE_COUNT), 3);
  assert.equal(moveScene(3, -1, SCENE_COUNT), 2);
});

test('moveScene stays at both scene boundaries', () => {
  assert.equal(moveScene(0, -1, SCENE_COUNT), 0);
  assert.equal(moveScene(SCENE_COUNT - 1, 1, SCENE_COUNT), SCENE_COUNT - 1);
});

test('parseStoredScene accepts numeric storage values and clamps them', () => {
  assert.equal(parseStoredScene('5', SCENE_COUNT), 5);
  assert.equal(parseStoredScene('99', SCENE_COUNT), SCENE_COUNT - 1);
});

test('parseStoredScene falls back to the first scene for invalid storage values', () => {
  assert.equal(parseStoredScene('hello', SCENE_COUNT), 0);
  assert.equal(parseStoredScene(null, SCENE_COUNT), 0);
});
