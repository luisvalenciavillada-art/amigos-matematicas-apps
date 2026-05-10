import {
  STORAGE_KEY_ALBUM_ISSUE_DEC,
  STORAGE_KEY_ALBUM_ISSUE_ROM
} from "./constants.js";

/**
 * Códigos fijos para el álbum «Amigos de las Matemáticas» (no se generan al vuelo).
 *
 * - 5 códigos ROM → solo lámina «Números romanos»
 * - 5 códigos DEC → solo lámina «Sistema decimal»
 * Ningún código aparece en las dos láminas: conjuntos disjuntos (prefijo distinto).
 *
 * En Excel podés asignar un tema o recompensa por fila; la app entrega el siguiente
 * código fijo de la lista elegida (rotación en este navegador), no al azar.
 */
export const ALBUM_ROM_CODES = [
  "ROM-K8N3-P7Q",
  "ROM-Q4W8-R3T",
  "ROM-H2J9-L5V",
  "ROM-P8N4-K6R",
  "ROM-Z3M7-Q1X"
];

export const ALBUM_DEC_CODES = [
  "DEC-A5B2-C8D",
  "DEC-W7Y4-Z9K",
  "DEC-T3R6-M2N",
  "DEC-L8P1-Q4S",
  "DEC-G9H5-J7K"
];

/** Referencia para tablas / Excel (mismos arrays que usa la app). */
export const ALBUM_CODES_REFERENCE = {
  laminaNumerosRomanos: [...ALBUM_ROM_CODES],
  laminaSistemaDecimal: [...ALBUM_DEC_CODES]
};

function pickNextFixedCode(pool, storageKey) {
  let idx = 0;
  try {
    idx = Number(localStorage.getItem(storageKey) || 0) % pool.length;
  } catch (_) {
    idx = 0;
  }
  const code = pool[idx];
  try {
    localStorage.setItem(storageKey, String(idx + 1));
  } catch (_) {
    /* ignore */
  }
  return code;
}

/**
 * @param {"rom"|"dec"} pref Elección en el menú principal.
 */
export function pickAlbumCodeByPreference(pref) {
  if (pref === "dec") {
    const code = pickNextFixedCode(ALBUM_DEC_CODES, STORAGE_KEY_ALBUM_ISSUE_DEC);
    return { code, sheetLabel: "Sistema decimal" };
  }
  const code = pickNextFixedCode(ALBUM_ROM_CODES, STORAGE_KEY_ALBUM_ISSUE_ROM);
  return { code, sheetLabel: "Números romanos" };
}
