import { MAP } from "./constants.js";

export function toRoman(num) {
  let n = Number(num);
  if (!Number.isInteger(n) || n < 1 || n > 3999) return null;
  let out = "";
  for (const [value, symbol] of MAP) {
    while (n >= value) {
      out += symbol;
      n -= value;
    }
  }
  return out;
}

export function toArabic(roman) {
  if (typeof roman !== "string") return null;
  const input = roman.trim().toUpperCase();
  if (!/^[IVXLCDM]+$/.test(input)) return null;
  let i = 0;
  let total = 0;
  while (i < input.length) {
    const pair = input.slice(i, i + 2);
    const pairMatch = MAP.find(([, sym]) => sym === pair);
    if (pairMatch) {
      total += pairMatch[0];
      i += 2;
      continue;
    }
    const single = MAP.find(([, sym]) => sym === input[i]);
    if (!single) return null;
    total += single[0];
    i += 1;
  }
  return toRoman(total) === input ? total : null;
}

/**
 * Una línea directa: CCX = 100+100+10 = 210
 */
export function romanCompactLine(roman) {
  const input = String(roman).trim().toUpperCase();
  if (!/^[IVXLCDM]+$/.test(input)) return "";
  const total = toArabic(input);
  if (total === null) {
    return `${input} → no válido como romano`;
  }
  const vals = [];
  let i = 0;
  while (i < input.length) {
    const pair = input.slice(i, i + 2);
    const pairMatch = MAP.find(([, sym]) => sym === pair);
    if (pairMatch) {
      vals.push(pairMatch[0]);
      i += 2;
      continue;
    }
    const single = MAP.find(([, sym]) => sym === input[i]);
    if (!single) return "";
    vals.push(single[0]);
    i += 1;
  }
  return `${input} = ${vals.join("+")} = ${total}`;
}

/** Una sola línea para el mensaje de error del quiz. */
export function explainQuizWrongLine(mode, answerStr) {
  if (mode === "toRoman") {
    return romanCompactLine(answerStr);
  }
  if (mode === "toArabic") {
    const n = Number(answerStr);
    if (!Number.isInteger(n) || n < 1 || n > 3999) return "";
    const r = toRoman(n);
    return r ? romanCompactLine(r) : "";
  }
  return "";
}
