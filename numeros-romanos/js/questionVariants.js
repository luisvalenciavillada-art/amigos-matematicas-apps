import { clamp, randomInt } from "./utils.js";
import { toRoman } from "./roman.js";

/** Parte de las preguntas mixtas serán de estos tipos (no solo “convierte N”). Un poco más bajo para dejar lugar a enunciados con contexto. */
export const ALTERNATE_MIX_CHANCE = 0.48;

/** Tramo símbolos: a veces comparar o diferencia, no solo “¿cuánto vale I?”. */
export const ALTERNATE_SYMBOLS_CHANCE = 0.4;

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * @param {{ r: string, a: string }[]} pool
 */
export function tryAlternateSymbolsQuestion(pool) {
  if (pool.length < 2) return null;
  let a = pool[randomInt(0, pool.length - 1)];
  let b = pool[randomInt(0, pool.length - 1)];
  let guard = 0;
  while (a.r === b.r && guard < 20) {
    b = pool[randomInt(0, pool.length - 1)];
    guard += 1;
  }
  if (a.r === b.r) return null;
  const va = Number(a.a);
  const vb = Number(b.a);
  if (Math.random() < 0.55) {
    const hi = va > vb ? a : b;
    const lines = [
      `¿Cuál letra vale más: ${a.r} o ${b.r}? Tocá la respuesta.`,
      `Entre ${a.r} y ${b.r}, tocá la que tiene el valor más alto.`
    ];
    return {
      prompt: lines[randomInt(0, lines.length - 1)],
      answer: hi.r,
      mode: "toRoman",
      choices: shuffle([a.r, b.r])
    };
  }
  const hi = va > vb ? a : b;
  const lo = va < vb ? a : b;
  const diff = Math.abs(va - vb);
  return {
    prompt: `¿Cuánto más vale ${hi.r} que ${lo.r}? Tocá el número en arábigo.`,
    answer: String(diff),
    mode: "toArabic"
  };
}

function makeCompareRomanAnswer(max) {
  let a = randomInt(1, max);
  let b = randomInt(1, max);
  let guard = 0;
  while (a === b && guard < 25) {
    b = randomInt(1, max);
    guard += 1;
  }
  if (a === b) return null;
  const ra = toRoman(a);
  const rb = toRoman(b);
  const hi = Math.max(a, b);
  const lines = [
    `¿Cuál vale más: ${ra} o ${rb}? Tocá el mayor.`,
    `Entre ${ra} y ${rb}, tocá el número romano más grande.`
  ];
  return {
    prompt: lines[randomInt(0, lines.length - 1)],
    answer: toRoman(hi),
    mode: "toRoman",
    choices: shuffle([ra, rb])
  };
}

function makeWhichRepresentsNQuestion(max) {
  const n = randomInt(4, max);
  let other = clamp(n + randomInt(3, 55), 1, max);
  if (other === n) other = clamp(n + 1, 1, max);
  let guard = 0;
  while (toRoman(other) === toRoman(n) && guard < 30) {
    other = clamp(other + 1, 1, max);
    guard += 1;
  }
  if (other === n || toRoman(other) === toRoman(n)) return null;
  const rOk = toRoman(n);
  const wrong = new Set([toRoman(other)]);
  let g = 0;
  while (wrong.size < 3 && g < 60) {
    const k = randomInt(1, max);
    if (k !== n) wrong.add(toRoman(k));
    g += 1;
  }
  const choices = shuffle([rOk, ...wrong]);
  return {
    prompt: `El ${n} bien escrito en romano es una de estas opciones. Tocá la correcta.`,
    answer: rOk,
    mode: "toRoman",
    choices
  };
}

function makeSequenceNextQuestion(max) {
  const len = randomInt(3, 4);
  const maxStart = max - len;
  if (maxStart < 1) return null;
  const start = randomInt(1, maxStart);
  const nums = [];
  for (let i = 0; i < len; i += 1) nums.push(start + i);
  const next = start + len;
  if (next > max) return null;
  const shown = nums.map((x) => toRoman(x)).join(", ");
  const correct = toRoman(next);
  const set = new Set([correct]);
  const neigh = [next - 1, next + 1, next - 2, next + 2, start - 1, nums[0] - 1];
  for (const x of shuffle(neigh)) {
    if (set.size >= 4) break;
    const v = clamp(x, 1, max);
    const r = toRoman(v);
    if (r) set.add(r);
  }
  let tries = 0;
  while (set.size < 4 && tries < 40) {
    set.add(toRoman(randomInt(1, max)));
    tries += 1;
  }
  return {
    prompt: `Serie: ${shown}… ¿Qué sigue? Tocá el siguiente en romano.`,
    answer: correct,
    mode: "toRoman",
    choices: shuffle([...set])
  };
}

const INVALID_CANDIDATES = ["IIII", "VIIII", "XXXX", "LL", "IIIII", "DD", "VV", "IIIIII"];

function makeInvalidRomanQuestion() {
  const inv = INVALID_CANDIDATES[randomInt(0, INVALID_CANDIDATES.length - 1)];
  let good = randomInt(8, 200);
  let rg = toRoman(good);
  let tries = 0;
  while ((rg === inv || rg.includes(inv)) && tries < 25) {
    good = randomInt(8, 200);
    rg = toRoman(good);
    tries += 1;
  }
  const choices = shuffle([inv, rg]);
  return {
    prompt: `Uno está mal escrito para las reglas romanas. Tocá el incorrecto.`,
    answer: inv,
    mode: "toRoman",
    choices
  };
}

function makeDifferenceQuestion(max) {
  let a = randomInt(2, max);
  let b = randomInt(2, max);
  let guard = 0;
  while (a === b && guard < 25) {
    b = randomInt(2, max);
    guard += 1;
  }
  if (a === b) return null;
  const hi = Math.max(a, b);
  const lo = Math.min(a, b);
  const d = hi - lo;
  if (d < 2) return null;
  return {
    prompt: `¿Cuánto le gana ${toRoman(hi)} a ${toRoman(lo)}? Tocá la diferencia en arábigo.`,
    answer: String(d),
    mode: "toArabic"
  };
}

function makeCompareArabicAnswer(max) {
  let a = randomInt(1, max);
  let b = randomInt(1, max);
  let guard = 0;
  while (a === b && guard < 25) {
    b = randomInt(1, max);
    guard += 1;
  }
  if (a === b) return null;
  const hi = Math.max(a, b);
  const ra = toRoman(a);
  const rb = toRoman(b);
  return {
    prompt: `Entre ${ra} y ${rb}, tocá cuánto vale el más grande (arábigo).`,
    answer: String(hi),
    mode: "toArabic"
  };
}

function makeRomanSumQuestion(max) {
  for (let t = 0; t < 18; t += 1) {
    const a = randomInt(1, Math.min(120, max - 2));
    const b = randomInt(1, Math.min(120, max - a));
    if (a + b <= max && a + b >= 4) {
      return {
        prompt: `Mini suma: ${toRoman(a)} + ${toRoman(b)}. Tocá el total en arábigo.`,
        answer: String(a + b),
        mode: "toArabic"
      };
    }
  }
  return null;
}

function makeMiddleRomanQuestion(max) {
  if (max < 12) return null;
  const setN = new Set();
  let guard = 0;
  while (setN.size < 3 && guard < 60) {
    setN.add(randomInt(1, max));
    guard += 1;
  }
  if (setN.size < 3) return null;
  const sorted = [...setN].sort((x, y) => x - y);
  const [lo, mid, hi] = sorted;
  const rl = toRoman(lo);
  const rm = toRoman(mid);
  const rh = toRoman(hi);
  const choices = shuffle([rl, rm, rh]);
  return {
    prompt: `Tres valores: ${choices.join(", ")}. Tocá el del medio.`,
    answer: rm,
    mode: "toRoman",
    choices
  };
}

/**
 * Preguntas con otra lógica que “escribí N en romano”.
 * @param {"toRoman"|"toArabic"} useMode En modo libre fijo, solo variantes compatibles.
 */
export function tryAlternateMixedQuestion(max, level, useMode) {
  const builders = [];

  if (useMode === "toRoman") {
    builders.push(
      () => makeCompareRomanAnswer(max),
      () => makeWhichRepresentsNQuestion(max),
      () => makeSequenceNextQuestion(max),
      () => makeMiddleRomanQuestion(max)
    );
    if (level >= 5) builders.push(() => makeInvalidRomanQuestion());
  } else {
    builders.push(
      () => makeDifferenceQuestion(max),
      () => makeCompareArabicAnswer(max),
      () => makeRomanSumQuestion(max)
    );
  }

  const order = shuffle(builders);
  for (const build of order) {
    const q = build();
    if (q && q.answer) return q;
  }
  return null;
}
