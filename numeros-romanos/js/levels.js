import { LEVEL_TABLE_DEFAULT, TOTAL_LEVELS, MENSAJE_NIVEL_NINOS, BASIC_SYMBOLS } from "./constants.js";
import { clamp } from "./utils.js";

export let levelTable = LEVEL_TABLE_DEFAULT;

export async function initLevelTable() {
  try {
    const res = await fetch("niveles.json", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length) levelTable = data;
    }
  } catch (_) {
    /* Sin servidor local (file://) se usa LEVEL_TABLE_DEFAULT */
  }
}

export function getLevelRow(level) {
  const idx = clamp(level, 1, TOTAL_LEVELS) - 1;
  return levelTable[idx];
}

export function getMaxByLevel(level) {
  const row = getLevelRow(level);
  if (row && row.maximo != null) {
    const m = Number(row.maximo);
    if (!Number.isNaN(m)) return clamp(m, 1, 3999);
  }
  return clamp(level * 140, 20, 3999);
}

export function getLevelTrack(level) {
  if (level <= 3) return "symbols";
  if (level <= 6) return "rules";
  return "mixed";
}

export function textoExtraParaNivel(level) {
  const i = clamp(level, 1, TOTAL_LEVELS) - 1;
  const msg = MENSAJE_NIVEL_NINOS[i];
  return msg ? ` ${msg}` : "";
}

export function symbolsForLevel(level) {
  if (level <= 2) {
    return BASIC_SYMBOLS.filter((s) => ["I", "V", "X"].includes(s.r));
  }
  return BASIC_SYMBOLS;
}
