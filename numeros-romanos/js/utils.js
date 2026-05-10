export function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

export function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
