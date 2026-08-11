function normalizedSceneCount(sceneCount) {
  if (!Number.isFinite(sceneCount)) return 1;
  return Math.max(1, Math.trunc(sceneCount));
}

function normalizedIndex(index) {
  return Number.isFinite(index) ? Math.trunc(index) : 0;
}

export function clampScene(index, sceneCount) {
  const count = normalizedSceneCount(sceneCount);
  const value = normalizedIndex(index);
  return Math.min(Math.max(value, 0), count - 1);
}

export function moveScene(current, direction, sceneCount) {
  const step = normalizedIndex(direction);
  return clampScene(normalizedIndex(current) + step, sceneCount);
}

export function parseStoredScene(value, sceneCount) {
  const parsed = Number(value);
  return clampScene(Number.isFinite(parsed) ? Math.trunc(parsed) : 0, sceneCount);
}
