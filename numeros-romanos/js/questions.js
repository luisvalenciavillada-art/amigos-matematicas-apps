import { HISTORIC_YEARS, FIRST_YEAR_QUIZ_LEVEL } from "./constants.js";
import { state } from "./state.js";
import { randomInt } from "./utils.js";
import { getLevelTrack, getMaxByLevel, symbolsForLevel } from "./levels.js";
import { toRoman } from "./roman.js";
import {
  pickEverydayToRomanPrompt,
  pickEverydayToArabicPrompt,
  pickHistoricToRomanPrompt,
  pickHistoricToArabicPrompt
} from "./questionContexts.js";
import {
  ALTERNATE_MIX_CHANCE,
  ALTERNATE_SYMBOLS_CHANCE,
  tryAlternateMixedQuestion,
  tryAlternateSymbolsQuestion
} from "./questionVariants.js";
import { attachPickChoices } from "./pickQuiz.js";

/** Pista mixta (7+): priorizar mini-relatos cotidianos frente a “convierte N” solo. */
function everydayContextChance(level) {
  if (level < 7) return 0;
  return Math.min(0.58, 0.36 + (level - 7) * 0.045);
}

/** Años con texto de historia (desde FIRST_YEAR_QUIZ_LEVEL). */
function historicYearContextChance(level) {
  if (level < FIRST_YEAR_QUIZ_LEVEL) return 0;
  return Math.min(0.52, 0.38 + (level - FIRST_YEAR_QUIZ_LEVEL) * 0.04);
}

function questionDedupeKey(q) {
  return `${q.mode}|${q.answer}`;
}

function finalizeQuestion(q) {
  if (!q) return q;
  return attachPickChoices(q, getMaxByLevel(state.level));
}

function pickWithoutImmediateRepeat(build) {
  for (let i = 0; i < 24; i += 1) {
    const q = finalizeQuestion(build());
    const k = questionDedupeKey(q);
    if (k !== state.lastQuestionKey) {
      state.lastQuestionKey = k;
      return q;
    }
  }
  const q = finalizeQuestion(build());
  state.lastQuestionKey = questionDedupeKey(q);
  return q;
}

function makeSymbolsQuestion() {
  const pool = symbolsForLevel(state.level);
  if (Math.random() < ALTERNATE_SYMBOLS_CHANCE) {
    const alt = tryAlternateSymbolsQuestion(pool);
    if (alt) return alt;
  }
  const pick = pool[randomInt(0, pool.length - 1)];
  const askValue = Math.random() > 0.5;
  if (askValue) {
    const templates = [
      () => `¿Qué valor tiene ${pick.r}? Tocá el número en arábigo.`,
      () => `¿Cuánto vale el símbolo ${pick.r}? Tocá la respuesta.`,
      () => `Si ves ${pick.r}, ¿cuánto vale en arábigo? Tocá el número.`,
      () => `Valor de ${pick.r} en arábigo — tocá la opción.`
    ];
    return {
      prompt: templates[randomInt(0, templates.length - 1)](),
      answer: pick.a,
      mode: "toArabic",
      pictoLetter: pick.r
    };
  }
  const templates = [
    () => `¿Qué letra romana representa el ${pick.a}? Tocá la letra.`,
    () => `El ${pick.a} con un solo símbolo romano — tocá la letra.`,
    () => `Representa ${pick.a} con una sola letra romana. Tocá cuál.`,
    () => `¿Cuál es la letra romana del ${pick.a}? Tocá la opción.`
  ];
  return {
    prompt: templates[randomInt(0, templates.length - 1)](),
    answer: pick.r,
    mode: "toRoman"
  };
}

function makeRulesQuestion() {
  const samples = [
    { prompt: "En la pared del museo dice sala XI. Si I va a la derecha de X, ¿cuánto vale XI?", answer: "11", mode: "toArabic" },
    { prompt: "Un capítulo del libro es IV. Si I va a la izquierda de V, ¿cuánto vale IV?", answer: "4", mode: "toArabic" },
    { prompt: "Si I va a la izquierda de V, ¿cuánto vale IV?", answer: "4", mode: "toArabic" },
    { prompt: "Si I va a la derecha de V, ¿cuánto vale VI?", answer: "6", mode: "toArabic" },
    { prompt: "Si I va a la izquierda de X, ¿cuánto vale IX?", answer: "9", mode: "toArabic" },
    { prompt: "Si I va a la derecha de X, ¿cuánto vale XI?", answer: "11", mode: "toArabic" },
    { prompt: "Si X va a la izquierda de L, ¿cuánto vale XL?", answer: "40", mode: "toArabic" },
    { prompt: "Si X va a la derecha de L, ¿cuánto vale LX?", answer: "60", mode: "toArabic" },
    { prompt: "Si X va a la izquierda de C, ¿cuánto vale XC?", answer: "90", mode: "toArabic" },
    { prompt: "Si X va a la derecha de C, ¿cuánto vale CX?", answer: "110", mode: "toArabic" },
    { prompt: "Si C va a la izquierda de D, ¿cuánto vale CD?", answer: "400", mode: "toArabic" },
    { prompt: "Si C va a la derecha de D, ¿cuánto vale DC?", answer: "600", mode: "toArabic" },
    { prompt: "Si C va a la izquierda de M, ¿cuánto vale CM?", answer: "900", mode: "toArabic" },
    { prompt: "¿Cuánto es IV en arábigo?", answer: "4", mode: "toArabic" },
    { prompt: "¿Cuánto es IX en arábigo?", answer: "9", mode: "toArabic" },
    { prompt: "¿Cuánto es XL en arábigo?", answer: "40", mode: "toArabic" },
    { prompt: "¿Cuánto es XC en arábigo?", answer: "90", mode: "toArabic" },
    { prompt: "14 en romano (suma y resta) — tocá la opción correcta.", answer: "XIV", mode: "toRoman" },
    { prompt: "19 en romano — tocá cómo se escribe.", answer: "XIX", mode: "toRoman" },
    { prompt: "49 en romano — tocá la correcta.", answer: "XLIX", mode: "toRoman" },
    { prompt: "99 en romano — tocá la opción.", answer: "XCIX", mode: "toRoman" },
    { prompt: "44 en romano — tocá la correcta.", answer: "XLIV", mode: "toRoman" },
    { prompt: "900 en romano — tocá la opción.", answer: "CM", mode: "toRoman" },
    { prompt: "400 en romano — tocá la correcta.", answer: "CD", mode: "toRoman" }
  ];
  return samples[randomInt(0, samples.length - 1)];
}

function makeMixedQuestion() {
  const max = getMaxByLevel(state.level);
  const m = state.mode;
  const useMode =
    m === "mixed"
      ? Math.random() > 0.5
        ? "toRoman"
        : "toArabic"
      : m === "toRoman" || m === "toArabic"
        ? m
        : "toRoman";

  if (Math.random() < ALTERNATE_MIX_CHANCE) {
    const alt = tryAlternateMixedQuestion(max, state.level, useMode);
    if (alt) return alt;
  }

  const pYear = historicYearContextChance(state.level);
  const pDay = everydayContextChance(state.level);
  const useYear = Math.random() < pYear;
  let n;
  if (useYear) {
    const ok = HISTORIC_YEARS.filter((y) => y <= max);
    n = ok.length ? ok[randomInt(0, ok.length - 1)] : randomInt(1, max);
  } else {
    n = randomInt(1, max);
  }

  const useEverydayStory = !useYear && Math.random() < pDay;

  if (useMode === "toRoman") {
    let line;
    if (useYear) {
      line = pickHistoricToRomanPrompt(n);
    } else if (useEverydayStory) {
      line = pickEverydayToRomanPrompt(n);
    } else {
      const romanTemplates = [
        (x) => `¿Cómo se escribe ${x} en números romanos? Tocá la opción.`,
        (x) => `${x} en romano — tocá la correcta.`,
        (x) => `Convierte ${x} a romano. Tocá la respuesta.`,
        (x) => `Pasa ${x} a número romano. Elegí tocando.`,
        (x) => `Número ${x} en romano: tocá cuál es.`
      ];
      line = romanTemplates[randomInt(0, romanTemplates.length - 1)](n);
    }
    return { prompt: line, answer: toRoman(n), mode: useMode };
  }

  const r = toRoman(n);
  let line;
  if (useYear) {
    line = pickHistoricToArabicPrompt(n, r);
  } else if (useEverydayStory) {
    line = pickEverydayToArabicPrompt(n, r);
  } else {
    const arabicTemplates = [
      (sym) => `¿Cuánto es ${sym} en arábigo? Tocá el número.`,
      (sym) => `Pasa ${sym} a arábigo — tocá la opción.`,
      (sym) => `${sym} en arábigo: tocá cuánto es.`,
      (sym) => `Valor arábigo de ${sym}: elegí tocando.`
    ];
    line = arabicTemplates[randomInt(0, arabicTemplates.length - 1)](r);
  }
  return { prompt: line, answer: String(n), mode: useMode };
}

export function makeQuestion() {
  const track = getLevelTrack(state.level);
  if (track === "symbols") return pickWithoutImmediateRepeat(() => makeSymbolsQuestion());
  if (track === "rules") return pickWithoutImmediateRepeat(() => makeRulesQuestion());
  return pickWithoutImmediateRepeat(() => makeMixedQuestion());
}
