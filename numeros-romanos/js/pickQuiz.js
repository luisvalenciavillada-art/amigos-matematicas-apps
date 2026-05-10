import { QUIZ_USE_PICK_UI } from "./constants.js";
import { randomInt } from "./utils.js";
import { toRoman } from "./roman.js";

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function buildRomanChoices(correctRoman, max, count = 4) {
  const c = String(correctRoman).toUpperCase();
  const set = new Set([c]);
  let guard = 0;
  while (set.size < count && guard < 120) {
    const n = randomInt(1, Math.max(1, max));
    const r = toRoman(n);
    if (r && r !== c) set.add(r);
    guard += 1;
  }
  return shuffle([...set]);
}

export function buildArabicChoices(correctStr, max, count = 4) {
  const c = String(correctStr);
  const set = new Set([c]);
  let guard = 0;
  while (set.size < count && guard < 120) {
    set.add(String(randomInt(1, Math.max(1, max))));
    guard += 1;
  }
  return shuffle([...set]);
}

/**
 * Añade respuesta por botones (sin teclado). Si ya viene `choices`, solo fija `interaction`.
 */
export function attachPickChoices(q, max) {
  if (!q || !QUIZ_USE_PICK_UI) return q;
  if (!q.choices || q.choices.length < 2) {
    if (q.mode === "toRoman") {
      q.choices = buildRomanChoices(String(q.answer).toUpperCase(), max, 4);
    } else {
      q.choices = buildArabicChoices(String(q.answer), max, 4);
    }
  }
  if (!q.choices || q.choices.length < 2) return q;
  q.interaction = "pick";
  return q;
}