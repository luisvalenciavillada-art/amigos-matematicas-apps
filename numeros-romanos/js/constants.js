export const TOTAL_LEVELS = 12;
export const QUESTIONS_PER_LEVEL = 4;
/** Tras un error en la ronda: tiempo para leer la corrección («No.» + explicación) antes de `finishLevel`. */
export const QUIZ_DELAY_AFTER_WRONG_MS = 5000;
/** Tras un acierto: tiempo mínimo para ver «¡Correcto!» antes de la siguiente pregunta. */
export const QUIZ_DELAY_AFTER_CORRECT_MS = 2000;
/** Tras terminar la ronda sin subir (repetís nivel): tiempo para leer «Perdiste la ronda…» antes de la pregunta 1. */
export const ROUND_GAP_AFTER_FINISH_MS = 5000;
/** Tras ganar la ronda y subir de nivel (o victoria final): lectura + celebración antes de seguir. */
export const LEVEL_UP_GAP_MS = 5000;
/** Solo confeti al subir de nivel; después se muestra la lección / repaso. */
export const LEVEL_UP_CONFETTI_FIRST_MS = 3000;
/** Para pasar de nivel hace falta acertar todas las preguntas de la ronda (igual que QUESTIONS_PER_LEVEL). */
export const MIN_CORRECT_TO_PASS = QUESTIONS_PER_LEVEL;
export const STORAGE_KEY = "romanokids_progress_v2";
/** Preferencia de código del álbum (lobby): rom | dec */
export const STORAGE_KEY_ALBUM_REWARD = "romanokids_album_reward_pref";
/** Rotación de los 5 códigos fijos por lámina (siguiente entrega = siguiente código del pool). */
export const STORAGE_KEY_ALBUM_ISSUE_ROM = "romanokids_album_issue_rom";
export const STORAGE_KEY_ALBUM_ISSUE_DEC = "romanokids_album_issue_dec";

/** Nivel donde pueden salir preguntas tipo “año” (contexto histórico; antes del bloque solo fechas). */
export const FIRST_YEAR_QUIZ_LEVEL = 8;

/** Respuestas del quiz con botones (tocar) en lugar del teclado. */
export const QUIZ_USE_PICK_UI = true;

export const MAP = [
  [1000, "M"],
  [900, "CM"],
  [500, "D"],
  [400, "CD"],
  [100, "C"],
  [90, "XC"],
  [50, "L"],
  [40, "XL"],
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"]
];

export const BASIC_SYMBOLS = [
  { r: "I", a: "1" },
  { r: "V", a: "5" },
  { r: "X", a: "10" },
  { r: "L", a: "50" },
  { r: "C", a: "100" },
  { r: "D", a: "500" },
  { r: "M", a: "1000" }
];

export const HISTORIC_YEARS = [
  395, 476, 800, 1066, 1254, 1492, 1500, 1776, 1810, 1886, 1945, 1998, 2000, 2024
];

/** Progresión condensada (12 etapas): menos repeticiones del mismo tema que con 18. */
export const LEVEL_TABLE_DEFAULT = [
  { nivel: 1, tema: "I, V, X", maximo: 20 },
  { nivel: 2, tema: "I, V, X", maximo: 60 },
  { nivel: 3, tema: "Reglas básicas", maximo: 100 },
  { nivel: 4, tema: "Sustracción IV e IX", maximo: 140 },
  { nivel: 5, tema: "Sustracción XL y XC", maximo: 220 },
  { nivel: 6, tema: "Sustracción CD y CM", maximo: 300 },
  { nivel: 7, tema: "Casos y conversión", maximo: 980 },
  { nivel: 8, tema: "Grandes números en contexto", maximo: 1680 },
  { nivel: 9, tema: "Historia y años", maximo: 2380 },
  { nivel: 10, tema: "Reto con situaciones", maximo: 3000 },
  { nivel: 11, tema: "Reto con situaciones", maximo: 3600 },
  { nivel: 12, tema: "Reto final", maximo: 3999 }
];

export const PICTO_DIR = "assets/pictos";

/** Texto claro para niños (no usar el campo crudo "tema" del JSON). */
export const MENSAJE_NIVEL_NINOS = [
  "En este nivel solo usamos las letras I, V y X.",
  "Seguimos con I, V y X y números un poco más grandes.",
  "Aprendemos reglas sencillas: cómo juntar letras sin equivocarnos.",
  "Truco nuevo: cuando una letra pequeña va antes, resta. IV es 4 e IX es 9.",
  "Con las decenas: XL es 40 y XC es 90 (la pequeña a la izquierda resta).",
  "Y con las centenas: CD es 400 y CM es 900.",
  "Muchas preguntas traen una mini-historia (feria, museo, equipo…) además del número.",
  "Números grandes; pueden aparecer años con una pista de historia.",
  "Enunciados con años: primero leé, después convertí.",
  "Variedad: comparar, historias cortas y años.",
  "Textos más largos: leé con calma antes de tocar.",
  "Último nivel: todo junto hasta 3999."
];
