import {
  TOTAL_LEVELS,
  QUESTIONS_PER_LEVEL,
  QUIZ_DELAY_AFTER_WRONG_MS,
  QUIZ_DELAY_AFTER_CORRECT_MS,
  ROUND_GAP_AFTER_FINISH_MS,
  LEVEL_UP_GAP_MS,
  LEVEL_UP_CONFETTI_FIRST_MS
} from "./constants.js";
import { state } from "./state.js";
import { saveProgress, saveAlbumRewardPreference } from "./storage.js";
import {
  initLevelTable,
  getLevelRow,
  getLevelTrack,
  textoExtraParaNivel,
  symbolsForLevel
} from "./levels.js";
import { pictoImgHtml } from "./pictos.js";
import { toRoman, toArabic, explainQuizWrongLine } from "./roman.js";
import { clamp } from "./utils.js";
import { makeQuestion } from "./questions.js";
import {
  playSuccessSound,
  playErrorSound,
  playLevelUpSound,
  playTapSound,
  playLobbyEntranceSound,
  playLobbyInstructionSound,
  preloadLobbyEntranceAudio,
  preloadLobbyInstructionAudio
} from "./audio.js";
import { pickAlbumCodeByPreference } from "./albumCodes.js";

/** Evita que `input` al vaciar campos tras convertir borre el recuadro de resultado. */
let practiceInputClearSuppressed = false;

/** Invalida `setTimeout` pendientes del quiz (acierto → siguiente pregunta) al terminar la ronda. */
let quizScheduleGen = 0;

function bumpQuizScheduleGen() {
  quizScheduleGen += 1;
}

function scheduleQuizCallback(delayMs, fn) {
  const token = quizScheduleGen;
  setTimeout(() => {
    if (token !== quizScheduleGen) return;
    fn();
  }, delayMs);
}

/** Campo al que aplican las teclas del teclado en pantalla (práctica). */
let practiceKeyTarget = "arabic";

function practicePreferOnScreenKeys() {
  if (typeof window.matchMedia !== "function") return false;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const narrow = window.matchMedia("(max-width: 896px)").matches;
  return coarse || narrow;
}

function dispatchPracticeInput(input) {
  if (!input) return;
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

function practiceAppendToActive(key) {
  const inp = practiceKeyTarget === "arabic" ? el.arabicInput : el.romanInput;
  if (!inp) return;
  playTapSound();
  if (practiceKeyTarget === "arabic") {
    if (!/^\d$/.test(key)) return;
    if (inp.value.length >= 4) return;
    inp.value += key;
  } else {
    const u = String(key).toUpperCase();
    if (!/[IVXLCDM]/.test(u)) return;
    if (inp.value.length >= 20) return;
    inp.value += u;
  }
  dispatchPracticeInput(inp);
}

function practiceBackspaceField() {
  const inp = practiceKeyTarget === "arabic" ? el.arabicInput : el.romanInput;
  if (!inp || !inp.value) return;
  playTapSound();
  inp.value = inp.value.slice(0, -1);
  dispatchPracticeInput(inp);
}

function practiceClearActiveField() {
  const inp = practiceKeyTarget === "arabic" ? el.arabicInput : el.romanInput;
  if (!inp) return;
  playTapSound();
  inp.value = "";
  dispatchPracticeInput(inp);
}

function renderPracticeKeypad() {
  if (!el.practiceKeypad || !practicePreferOnScreenKeys()) return;
  const root = el.practiceKeypad;
  root.innerHTML = "";
  const keys =
    practiceKeyTarget === "arabic"
      ? ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"]
      : ["I", "V", "X", "L", "C", "D", "M"];
  keys.forEach((key) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = key;
    btn.addEventListener("click", () => practiceAppendToActive(key));
    root.appendChild(btn);
  });
  const clearBtn = document.createElement("button");
  clearBtn.type = "button";
  clearBtn.className = "ghostKey";
  clearBtn.textContent = "Borrar";
  clearBtn.addEventListener("click", practiceBackspaceField);
  root.appendChild(clearBtn);
  const resetBtn = document.createElement("button");
  resetBtn.type = "button";
  resetBtn.className = "ghostKey";
  resetBtn.textContent = "Limpiar";
  resetBtn.addEventListener("click", practiceClearActiveField);
  root.appendChild(resetBtn);
}

function setPracticeKeyTarget(target) {
  if (target !== "arabic" && target !== "roman") return;
  practiceKeyTarget = target;
  paintPracticeKeyTarget();
}

function paintPracticeKeyTarget() {
  if (!practicePreferOnScreenKeys()) return;
  if (el.practiceKeypadTargetLabel) {
    el.practiceKeypadTargetLabel.textContent =
      practiceKeyTarget === "arabic" ? "número arábigo" : "número romano";
  }
  document.querySelectorAll(".converterColumn[data-practice-field]").forEach((col) => {
    col.classList.toggle("is-active", col.dataset.practiceField === practiceKeyTarget);
  });
  renderPracticeKeypad();
}

function paintPracticeInputMode() {
  const onScreen = practicePreferOnScreenKeys();
  if (el.arabicInput) {
    el.arabicInput.readOnly = onScreen;
    el.arabicInput.setAttribute("inputmode", onScreen ? "none" : "numeric");
  }
  if (el.romanInput) {
    el.romanInput.readOnly = onScreen;
    el.romanInput.setAttribute("inputmode", onScreen ? "none" : "text");
  }
  if (el.practiceKeypadWrap) el.practiceKeypadWrap.hidden = !onScreen;
  if (el.practiceKeypadHint) el.practiceKeypadHint.hidden = !onScreen;
  if (onScreen) {
    paintPracticeKeyTarget();
  } else {
    document.querySelectorAll(".converterColumn[data-practice-field]").forEach((col) => {
      col.classList.remove("is-active");
    });
  }
}

const el = {
  mode: document.getElementById("mode"),
  levelInfo: document.getElementById("levelInfo"),
  scoreInfo: document.getElementById("scoreInfo"),
  stageTitle: document.getElementById("stageTitle"),
  lessonBody: document.getElementById("lessonBody"),
  toggleLessonBtn: document.getElementById("toggleLessonBtn"),
  lessonSection: document.getElementById("lessonSection"),
  lessonText: document.getElementById("lessonText"),
  symbolBoard: document.getElementById("symbolBoard"),
  quizPlaySurface: document.getElementById("quizPlaySurface"),
  questionTitle: document.getElementById("questionTitle"),
  questionText: document.getElementById("questionText"),
  questionPicto: document.getElementById("questionPicto"),
  answerInput: document.getElementById("answerInput"),
  keypad: document.getElementById("keypad"),
  submitBtn: document.getElementById("submitBtn"),
  feedback: document.getElementById("feedback"),
  progressBar: document.getElementById("progressBar"),
  roundInfo: document.getElementById("roundInfo"),
  resetProgressBtn: document.getElementById("resetProgressBtn"),
  soundToggleBtn: document.getElementById("soundToggleBtn"),
  freeModeSection: document.getElementById("freeModeSection"),
  converterSection: document.getElementById("converterSection"),
  arabicInput: document.getElementById("arabicInput"),
  romanInput: document.getElementById("romanInput"),
  toRomanBtn: document.getElementById("toRomanBtn"),
  toArabicBtn: document.getElementById("toArabicBtn"),
  convertResult: document.getElementById("convertResult"),
  practiceKeypad: document.getElementById("practiceKeypad"),
  practiceKeypadWrap: document.getElementById("practiceKeypadWrap"),
  practiceKeypadHint: document.getElementById("practiceKeypadHint"),
  practiceKeypadTargetLabel: document.getElementById("practiceKeypadTargetLabel"),
  devLevelReview: document.getElementById("devLevelReview"),
  devLevelSelect: document.getElementById("devLevelSelect"),
  devLevelGoBtn: document.getElementById("devLevelGoBtn"),
  choicePanel: document.getElementById("choicePanel"),
  albumCodeBanner: document.getElementById("albumCodeBanner"),
  albumCodeSheetLabel: document.getElementById("albumCodeSheetLabel"),
  albumCodeValue: document.getElementById("albumCodeValue"),
  albumRewardPick: document.getElementById("albumRewardPick")
};

function paintLobbyAlbumPick() {
  if (!el.albumRewardPick) return;
  const p = state.albumRewardPreference === "dec" ? "dec" : "rom";
  el.albumRewardPick.value = p;
  state.albumRewardPreference = p;
}

function hideAlbumCodeBanner() {
  if (el.albumCodeBanner) el.albumCodeBanner.hidden = true;
}

function showAlbumCodeReward(reward) {
  if (!el.albumCodeBanner || !el.albumCodeValue || !el.albumCodeSheetLabel) return;
  el.albumCodeSheetLabel.textContent = reward.sheetLabel;
  el.albumCodeValue.textContent = reward.code;
  el.albumCodeBanner.hidden = false;
  requestAnimationFrame(() => {
    el.albumCodeBanner?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
}

function setVictoryCompletionUI(active) {
  state.showVictoryCompletionUI = active;
  document.getElementById("gameShell")?.classList.toggle("all-levels-complete", active);
}

/** Quita la consigna anterior y oculta el panel del quiz hasta la siguiente pregunta (sin textos tipo «preparando…»). */
function clearQuizSurfaceBetweenRounds() {
  state.current = null;
  state.typedAnswer = "";
  if (el.quizPlaySurface) el.quizPlaySurface.hidden = true;
  if (el.questionPicto) {
    el.questionPicto.hidden = true;
    el.questionPicto.innerHTML = "";
  }
  if (el.choicePanel) {
    el.choicePanel.hidden = true;
    el.choicePanel.innerHTML = "";
  }
  if (el.keypad) el.keypad.innerHTML = "";
  if (el.answerInput) {
    el.answerInput.textContent = "Tu respuesta";
    el.answerInput.classList.add("empty");
  }
  if (el.submitBtn) el.submitBtn.hidden = false;
}

function clearPracticeConvertResult() {
  if (!el.convertResult) return;
  el.convertResult.textContent = "El resultado aparece aquí al tocar «Convertir».";
  el.convertResult.className = "convertResultBox convertResultPlaceholder";
}

function setPracticeConvertResult(text, variant) {
  if (!el.convertResult) return;
  el.convertResult.textContent = text;
  el.convertResult.className =
    variant === "ok"
      ? "convertResultBox convertResultOk"
      : "convertResultBox convertResultErr";
}

function clearPracticeInputsOnly() {
  if (el.arabicInput) el.arabicInput.value = "";
  if (el.romanInput) el.romanInput.value = "";
}

function paintSoundToggle() {
  el.soundToggleBtn.textContent = state.soundEnabled ? "Sonido: activado" : "Sonido: apagado";
}

function syncModeSelect() {
  if (!el.mode) return;
  const allowed = new Set(["mixed", "toRoman", "toArabic"]);
  if (!allowed.has(state.mode)) {
    state.mode = "mixed";
  }
  el.mode.value = state.mode;
}

function paintFreePracticeVisibility() {
  /** Solo en la pista mixta del juego (nivel 7+) se muestra el selector `state.mode`. */
  const show = getLevelTrack(state.level) === "mixed";
  if (el.freeModeSection) {
    el.freeModeSection.hidden = !show;
  }
  if (show) {
    syncModeSelect();
  }
}

function paintShell() {
  const lobby = document.getElementById("lobbyShell");
  const practice = document.getElementById("practiceShell");
  const game = document.getElementById("gameShell");
  const s = state.appShell;
  if (lobby) lobby.hidden = s !== "lobby";
  if (practice) practice.hidden = s !== "practice";
  if (game) game.hidden = s !== "game";
  document.body.classList.toggle("view-lobby", s === "lobby");
  document.body.classList.toggle("view-practice", s === "practice");
  document.body.classList.toggle("view-game", s === "game");
  window.scrollTo(0, 0);
}

function enterLobby() {
  if (el.devLevelReview) el.devLevelReview.hidden = true;
  state.appShell = "lobby";
  document.body.classList.remove("lesson-repaso-open");
  hideAlbumCodeBanner();
  setVictoryCompletionUI(false);
  paintShell();
  paintLobbyAlbumPick();
}

function enterPracticeMode() {
  state.appShell = "practice";
  document.body.classList.remove("lesson-repaso-open");
  hideAlbumCodeBanner();
  setVictoryCompletionUI(false);
  clearPracticeConvertResult();
  practiceKeyTarget = "arabic";
  paintShell();
  paintPracticeInputMode();
}

function refreshGameView() {
  paintSoundToggle();
  paintHeader();
  paintLesson();
  paintRound();
  paintLessonVisibility();
  if (state.current) {
    if (el.quizPlaySurface) el.quizPlaySurface.hidden = false;
    el.questionTitle.textContent = `Pregunta ${state.answered + 1}`;
    el.questionText.textContent = state.current.prompt;
    paintQuestionPicto();
    renderQuizInput();
    el.feedback.textContent = "";
    el.feedback.className = "";
  } else {
    nextQuestion();
  }
}

function enterGameMode() {
  state.appShell = "game";
  /** Cada vez que se entra al juego, el modo libre vuelve a Mixto (evita valor “pegado” o autocompletado del navegador). */
  state.mode = "mixed";
  if (el.mode) el.mode.value = "mixed";
  hideAlbumCodeBanner();
  setVictoryCompletionUI(false);
  paintShell();
  refreshGameView();
}

function paintPlayStatusBar() {
  const lvl = document.getElementById("statusLevel");
  const scr = document.getElementById("statusScore");
  const rnd = document.getElementById("statusRound");
  const fill = document.getElementById("statusProgressFill");
  if (lvl) lvl.textContent = `Nv. ${state.level}/${TOTAL_LEVELS}`;
  if (scr) scr.textContent = `${state.score} pts`;
  if (rnd) rnd.textContent = `${state.answered}/${QUESTIONS_PER_LEVEL}`;
  if (fill) {
    const pct = (state.answered / QUESTIONS_PER_LEVEL) * 100;
    fill.style.width = `${pct}%`;
  }
  paintStreak();
}

function paintStreak() {
  const label = state.streak >= 2 ? `Racha ${state.streak}` : "";
  const mob = document.getElementById("statusStreak");
  const badge = document.getElementById("streakBadge");
  if (mob) {
    mob.textContent = label;
    mob.hidden = !label;
  }
  if (badge) {
    badge.textContent = label;
    badge.hidden = !label;
  }
}

function paintHeader() {
  el.levelInfo.textContent = `Nivel ${state.level} de ${TOTAL_LEVELS}`;
  el.scoreInfo.textContent = `Puntaje: ${state.score}`;
  if (el.devLevelSelect) {
    el.devLevelSelect.value = String(state.level);
  }
  paintPlayStatusBar();
  paintFreePracticeVisibility();
}

function fillDevLevelSelect() {
  if (!el.devLevelSelect) return;
  el.devLevelSelect.innerHTML = "";
  for (let i = 1; i <= TOTAL_LEVELS; i += 1) {
    const opt = document.createElement("option");
    opt.value = String(i);
    opt.textContent = `Nivel ${i}`;
    el.devLevelSelect.appendChild(opt);
  }
  el.devLevelSelect.value = String(clamp(state.level, 1, TOTAL_LEVELS));
}

/** Solo para revisar contenido: no llama a saveProgress. */
function jumpToLevelForReview() {
  if (!el.devLevelSelect) return;
  bumpQuizScheduleGen();
  const n = clamp(Number(el.devLevelSelect.value), 1, TOTAL_LEVELS);
  state.level = n;
  state.answered = 0;
  state.correct = 0;
  state.stage = "lesson";
  state.typedAnswer = "";
  state.lastQuestionKey = null;
  setVictoryCompletionUI(false);
  const row = getLevelRow(n);
  const tema = row && row.tema ? row.tema : "—";
  const max = row && row.maximo != null ? row.maximo : "—";
  paintHeader();
  paintLesson();
  /** Revisión explícita: mostrar el repaso abierto. */
  state.lessonCollapsed = false;
  paintLessonVisibility();
  paintRound();
  setFeedback(`Revisión: nivel ${n} — ${tema}. Tope: ${max}.`, true);
  nextQuestion();
}

function paintLessonVisibility() {
  if (!el.lessonBody || !el.toggleLessonBtn) return;
  if (state.lessonCollapsed) {
    el.lessonBody.hidden = true;
    el.toggleLessonBtn.textContent = "Ver repaso";
    el.toggleLessonBtn.setAttribute("aria-expanded", "false");
  } else {
    el.lessonBody.hidden = false;
    el.toggleLessonBtn.textContent = "Ocultar repaso";
    el.toggleLessonBtn.setAttribute("aria-expanded", "true");
  }
  const mobile = typeof window.matchMedia === "function" && window.matchMedia("(max-width: 640px)").matches;
  document.body.classList.toggle("lesson-repaso-open", mobile && !state.lessonCollapsed);
}

function paintLesson() {
  const track = getLevelTrack(state.level);
  const extraNivel = textoExtraParaNivel(state.level);

  if (track === "symbols") {
    el.stageTitle.textContent = "Lección: letras básicas y valores";
    el.lessonText.textContent =
      `Aprende los símbolos romanos y su valor. El dibujo te ayuda a recordar la forma.${extraNivel}`;
    const pool = symbolsForLevel(state.level);
    el.symbolBoard.innerHTML = pool
      .map(
        (s) => `
      <div class="symbolCard">
        ${pictoImgHtml(s.r)}
        <b>${s.r}</b><span>${s.a}</span>
      </div>`
      )
      .join("");
  } else if (track === "rules") {
    el.stageTitle.textContent = "Lección: reglas de posición";
    el.lessonText.textContent =
      `Si un número menor va a la derecha, suma. Si va a la izquierda, resta.${extraNivel}`;
    el.symbolBoard.innerHTML = `
      <div class="symbolCard"><b>VI</b><span>5 + 1 = 6</span></div>
      <div class="symbolCard"><b>IV</b><span>5 - 1 = 4</span></div>
      <div class="symbolCard"><b>LX</b><span>50 + 10 = 60</span></div>
      <div class="symbolCard"><b>XL</b><span>50 - 10 = 40</span></div>
    `;
  } else {
    el.stageTitle.textContent = "Lección: práctica combinada";
    el.lessonText.textContent =
      `Conversiones en ambas direcciones; más adelante aparecen años y contextos.${extraNivel}`;
    el.symbolBoard.innerHTML = "";
  }

  /** El texto/dibujos del repaso se actualizan aquí; mostrar u ocultar lo decide el usuario con el botón (no forzar cierre). */
  paintLessonVisibility();
}

function paintRound() {
  el.roundInfo.textContent = `${state.answered}/${QUESTIONS_PER_LEVEL}`;
  const pct = (state.answered / QUESTIONS_PER_LEVEL) * 100;
  el.progressBar.style.width = `${pct}%`;
  paintPlayStatusBar();
  paintStreak();
}

function paintTypedAnswer() {
  if (!state.typedAnswer) {
    el.answerInput.textContent = "Tu respuesta";
    el.answerInput.classList.add("empty");
    return;
  }
  el.answerInput.textContent = state.typedAnswer;
  el.answerInput.classList.remove("empty");
}

function appendKey(value) {
  if (!state.current) return;
  playTapSound();
  if (state.current.mode === "toRoman") {
    state.typedAnswer += value.toUpperCase();
  } else {
    state.typedAnswer += value;
  }
  paintTypedAnswer();
}

function backspaceKey() {
  playTapSound();
  state.typedAnswer = state.typedAnswer.slice(0, -1);
  paintTypedAnswer();
}

function clearKey() {
  playTapSound();
  state.typedAnswer = "";
  paintTypedAnswer();
}

function renderKeypad() {
  if (!state.current) return;
  const isRoman = state.current.mode === "toRoman";
  const keys = isRoman
    ? ["I", "V", "X", "L", "C", "D", "M"]
    : ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];

  el.keypad.innerHTML = "";
  keys.forEach((key) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = key;
    btn.addEventListener("click", () => appendKey(key));
    el.keypad.appendChild(btn);
  });

  const clearBtn = document.createElement("button");
  clearBtn.type = "button";
  clearBtn.className = "ghostKey";
  clearBtn.textContent = "Borrar";
  clearBtn.addEventListener("click", backspaceKey);
  el.keypad.appendChild(clearBtn);

  const resetBtn = document.createElement("button");
  resetBtn.type = "button";
  resetBtn.className = "ghostKey";
  resetBtn.textContent = "Limpiar";
  resetBtn.addEventListener("click", clearKey);
  el.keypad.appendChild(resetBtn);
}

function renderQuizInput() {
  if (!state.current || !el.choicePanel) {
    paintTypedAnswer();
    renderKeypad();
    return;
  }
  const q = state.current;
  if (q.interaction === "pick" && q.choices && q.choices.length >= 2) {
    el.keypad.hidden = true;
    el.choicePanel.hidden = false;
    el.submitBtn.hidden = true;
    el.answerInput.textContent = "Elegí una opción abajo";
    el.answerInput.classList.add("empty");
    el.choicePanel.innerHTML = "";
    q.choices.forEach((label) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choiceBtn";
      btn.textContent = label;
      btn.addEventListener("click", () => submitPickedAnswer(label));
      el.choicePanel.appendChild(btn);
    });
  } else {
    el.choicePanel.hidden = true;
    el.choicePanel.innerHTML = "";
    el.keypad.hidden = false;
    el.submitBtn.hidden = false;
    paintTypedAnswer();
    renderKeypad();
  }
}

function paintQuestionPicto() {
  const q = state.current;
  const letter = q && q.pictoLetter;
  if (!el.questionPicto) return;
  if (letter) {
    el.questionPicto.hidden = false;
    el.questionPicto.innerHTML = pictoImgHtml(letter, "questionPictoImg");
  } else {
    el.questionPicto.hidden = true;
    el.questionPicto.innerHTML = "";
  }
}

function setFeedback(msg, ok, extraClass) {
  el.feedback.textContent = msg;
  el.feedback.className = ok ? "ok" : "bad";
  if (extraClass) el.feedback.className += ` ${extraClass}`;
}

/** Quita el mensaje de la última respuesta para que no quede junto a la pregunta nueva (solo en la misma ronda). */
function clearStaleRoundFeedback() {
  el.feedback.textContent = "";
  el.feedback.className = "";
}

function nextQuestion() {
  state.inputLocked = false;
  if (el.quizPlaySurface) el.quizPlaySurface.hidden = false;
  /** Ya en modo práctica de la ronda: no mostrar «Correcto»/«No» mezclado con la siguiente consigna. */
  if (state.stage === "practice") {
    clearStaleRoundFeedback();
  }
  const wasLesson = state.stage === "lesson";
  if (wasLesson) {
    state.stage = "practice";
    if (state.suppressLessonFeedbackOnce) {
      state.suppressLessonFeedbackOnce = false;
    } else {
      setFeedback("Lee la lección y responde.", true);
    }
  }
  state.current = makeQuestion();
  state.typedAnswer = "";
  el.questionTitle.textContent = `Pregunta ${state.answered + 1}`;
  el.questionText.textContent = state.current.prompt;
  paintQuestionPicto();
  renderQuizInput();
  if (wasLesson) {
    /** No cerrar el repaso al pasar a la 1.ª pregunta: el usuario elige Ver/Ocultar repaso. */
    if (typeof window.matchMedia === "function" && window.matchMedia("(max-width: 640px)").matches) {
      requestAnimationFrame(() => {
        el.questionTitle?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }
}

function finishLevel() {
  bumpQuizScheduleGen();
  state.lastQuestionKey = null;
  const onFinalLevel = state.level >= TOTAL_LEVELS;
  /** Todas las preguntas de la ronda bien para pasar de nivel o completar el juego. */
  const passed = state.correct === QUESTIONS_PER_LEVEL;
  let victoryCompletionRound = false;

  if (passed) {
    playLevelUpSound();
    state.score += state.correct * 10;
    const alreadyAtLastLevel = state.level >= TOTAL_LEVELS;
    if (alreadyAtLastLevel) {
      victoryCompletionRound = true;
      state.suppressLessonFeedbackOnce = true;
      showAlbumCodeReward(pickAlbumCodeByPreference(state.albumRewardPreference));
      setFeedback(
        [
          `¡Felicitaciones! Completaste los ${TOTAL_LEVELS} niveles. Tu código del álbum está en el recuadro de abajo.`,
          `«Menú principal»: volvé al menú inicial para cambiar de lámina (romanos o decimal) si querés el otro código, o para entrar otra vez al modo juego.`,
          `«Práctica libre»: solo el convertidor arábigo ↔ romano, sin niveles ni puntaje.`,
          `¿Querés repetir los ${TOTAL_LEVELS} niveles con la misma lámina que ya elegiste? Tocá «Reiniciar progreso»: tu partida vuelve al nivel 1 y, cuando completes de nuevo, podés obtener otro código de esa misma lámina.`
        ].join("\n\n"),
        true
      );
      setVictoryCompletionUI(true);
    } else {
      setVictoryCompletionUI(false);
      setFeedback("Excelente. Subes de nivel.", true);
      state.level = clamp(state.level + 1, 1, TOTAL_LEVELS);
    }

  } else {
    setVictoryCompletionUI(false);
    setFeedback(
      [
        "¡No pasa nada! Si en esta ronda te equivocás en alguna pregunta, volvemos a intentar el mismo nivel desde el principio.",
        "Para poder pasar de nivel tenés que acertar todas las preguntas de la ronda, una tras otra, sin ningún error.",
        "Empezamos otra vez desde la primera pregunta. ¡Seguí así que lo vas a lograr!"
      ].join("\n\n"),
      false,
      "feedback--roundLost"
    );
    state.score += state.correct * 4;
  }
  state.answered = 0;
  state.correct = 0;
  state.stage = "lesson";
  saveProgress(state);
  paintHeader();

  /** Subir de nivel (no victoria final): primero solo confeti ~3 s; la tarjeta de lección aparece después. */
  const levelUpShowLessonLater = passed && !victoryCompletionRound;
  const skipMotionEffects =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!victoryCompletionRound) {
    clearQuizSurfaceBetweenRounds();
    if (levelUpShowLessonLater && !skipMotionEffects) {
      if (el.lessonSection) el.lessonSection.hidden = true;
      triggerLevelCelebration(LEVEL_UP_CONFETTI_FIRST_MS + 600);
      scheduleQuizCallback(LEVEL_UP_CONFETTI_FIRST_MS, () => {
        if (el.lessonSection) el.lessonSection.hidden = false;
        /** Repaso colapsado («Ver repaso») y primera pregunta del nivel nuevo a la vez. */
        state.lessonCollapsed = true;
        paintLesson();
        nextQuestion();
      });
    } else if (passed) {
      state.lessonCollapsed = true;
      paintLesson();
      nextQuestion();
    } else {
      paintLesson();
      const gap = onFinalLevel ? LEVEL_UP_GAP_MS : ROUND_GAP_AFTER_FINISH_MS;
      scheduleQuizCallback(gap, nextQuestion);
    }
  }
  paintRound();
  if (victoryCompletionRound) {
    triggerLevelCelebration(LEVEL_UP_GAP_MS + 800);
    /** Victoria final: 5 s para leer + celebración antes de desbloquear interacción. */
    setTimeout(() => {
      state.inputLocked = false;
    }, LEVEL_UP_GAP_MS);
  }
}

const CONFETTI_COLORS = ["#f472b6", "#22d3ee", "#a78bfa", "#fbbf24", "#34d399", "#fb7185", "#818cf8"];

/** Confeti + destello al subir de nivel o al completar los 12 niveles (respeta “menos movimiento”). */
function triggerLevelCelebration(removeAfterMs = 5200) {
  if (typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }
  const layer = document.createElement("div");
  layer.className = "celebrationOverlay";
  layer.setAttribute("aria-hidden", "true");
  const flash = document.createElement("div");
  flash.className = "celebrationFlash";
  layer.appendChild(flash);
  for (let i = 0; i < 70; i += 1) {
    const p = document.createElement("span");
    p.className = "confettiPiece";
    p.style.left = `${Math.random() * 100}%`;
    p.style.setProperty("--drift", `${(Math.random() - 0.5) * 140}px`);
    p.style.animationDuration = `${2 + Math.random() * 2.2}s`;
    p.style.animationDelay = `${Math.random() * 0.35}s`;
    p.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    layer.appendChild(p);
  }
  document.body.appendChild(layer);
  requestAnimationFrame(() => layer.classList.add("celebrationOverlay--on"));
  setTimeout(() => {
    layer.classList.add("celebrationOverlay--out");
    setTimeout(() => layer.remove(), 550);
  }, removeAfterMs);
}

function normalizeQuizAnswer(mode, raw) {
  return mode === "toRoman" ? String(raw).trim().toUpperCase() : String(raw).trim();
}

function commitAnswer(rawInput) {
  if (!state.current || state.inputLocked) return;
  state.inputLocked = true;
  try {
    const q = state.current;
    const user = normalizeQuizAnswer(q.mode, rawInput);
    const expected = normalizeQuizAnswer(q.mode, q.answer);
    const ok = user === expected;
    state.answered += 1;

    if (!ok) {
      state.streak = 0;
      let msg = "No.";
      const line = explainQuizWrongLine(q.mode, q.answer);
      if (line) msg += `\n${line}`;
      else msg += ` Correcto: ${q.answer}.`;
      setFeedback(msg, false);
      playErrorSound();
      paintRound();
      /** Tras leer el error, `finishLevel` reinicia la ronda en el mismo nivel (no hay más preguntas en esta ronda). */
      scheduleQuizCallback(QUIZ_DELAY_AFTER_WRONG_MS, finishLevel);
      return;
    }

    state.correct += 1;
    state.streak += 1;
    setFeedback("¡Correcto!", true);
    playSuccessSound();
    paintRound();
    if (state.answered >= QUESTIONS_PER_LEVEL) {
      finishLevel();
    } else {
      scheduleQuizCallback(QUIZ_DELAY_AFTER_CORRECT_MS, nextQuestion);
    }
  } catch (err) {
    console.error(err);
    state.inputLocked = false;
    setFeedback("Algo salió mal al procesar la respuesta. Probá otra vez o recargá la página.", false);
  }
}

function submitPickedAnswer(label) {
  if (!state.current || state.inputLocked) return;
  if (state.current.interaction !== "pick") return;
  playTapSound();
  commitAnswer(label);
}

function submitAnswer() {
  if (!state.current || state.inputLocked) return;
  if (state.current.interaction === "pick") {
    setFeedback("Tocá una de las opciones.", false);
    return;
  }
  const raw = state.typedAnswer.trim();
  if (!raw) {
    setFeedback("Escribe una respuesta.", false);
    return;
  }
  commitAnswer(raw);
}

/** Panel elegir nivel: tres clics seguidos en «Menú principal» alternan mostrar/ocultar; si no completás el triple, al cabo de un momento ese clic cuenta como ir al menú. */
const GAME_LOBBY_TRIPLE_MS = 480;

function bindGameToLobbyForDevReview() {
  const btn = document.getElementById("gameToLobbyBtn");
  if (!btn) return;
  let tapCount = 0;
  let tapTimer = null;
  btn.addEventListener("click", () => {
    tapCount += 1;
    clearTimeout(tapTimer);
    if (tapCount >= 3) {
      tapCount = 0;
      if (el.devLevelReview) {
        el.devLevelReview.hidden = !el.devLevelReview.hidden;
        if (!el.devLevelReview.hidden) {
          fillDevLevelSelect();
          el.devLevelSelect?.focus();
        }
        if (state.soundEnabled) playTapSound();
      }
      return;
    }
    tapTimer = setTimeout(() => {
      if (tapCount > 0 && tapCount < 3) enterLobby();
      tapCount = 0;
    }, GAME_LOBBY_TRIPLE_MS);
  });
}

function bindEvents() {
  let lastLobbyInstrAt = 0;
  const triggerLobbyInstruction = () => {
    const t = Date.now();
    if (t - lastLobbyInstrAt < 380) return;
    lastLobbyInstrAt = t;
    playTapSound();
    playLobbyInstructionSound();
  };
  const lobbyInstrBtn = document.getElementById("lobbyInstructionBtn");
  if (lobbyInstrBtn) {
    /** `pointerdown` encadena mejor el audio con el gesto en iOS que solo `click`. */
    lobbyInstrBtn.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      triggerLobbyInstruction();
    });
    /** Ratón/teclado: el dedupe evita doble sonido con `pointerdown` + `click`. */
    lobbyInstrBtn.addEventListener("click", () => triggerLobbyInstruction());
  }

  el.albumRewardPick?.addEventListener("change", () => {
    const v = el.albumRewardPick.value === "dec" ? "dec" : "rom";
    state.albumRewardPreference = v;
    saveAlbumRewardPreference(v);
  });

  document.getElementById("choosePracticeBtn")?.addEventListener("click", enterPracticeMode);
  document.getElementById("chooseGameBtn")?.addEventListener("click", enterGameMode);
  document.getElementById("practiceToLobbyBtn")?.addEventListener("click", enterLobby);
  document.getElementById("practiceToGameBtn")?.addEventListener("click", enterGameMode);
  document.getElementById("gameToPracticeBtn")?.addEventListener("click", enterPracticeMode);
  bindGameToLobbyForDevReview();

  el.submitBtn.addEventListener("click", submitAnswer);

  el.mode.addEventListener("change", () => {
    bumpQuizScheduleGen();
    state.mode = el.mode.value;
    state.lastQuestionKey = null;
    state.answered = 0;
    state.correct = 0;
    state.inputLocked = false;
    state.stage = "practice";
    paintRound();
    setFeedback("Modo de juego actualizado.", true);
    nextQuestion();
  });

  el.toggleLessonBtn.addEventListener("click", () => {
    state.lessonCollapsed = !state.lessonCollapsed;
    paintLessonVisibility();
  });

  el.resetProgressBtn.addEventListener("click", () => {
    bumpQuizScheduleGen();
    state.level = 1;
    state.score = 0;
    state.answered = 0;
    state.correct = 0;
    state.streak = 0;
    state.inputLocked = false;
    state.stage = "lesson";
    state.typedAnswer = "";
    state.lastQuestionKey = null;
    state.lessonCollapsed = true;
    state.mode = "mixed";
    if (el.mode) el.mode.value = "mixed";
    hideAlbumCodeBanner();
    state.suppressLessonFeedbackOnce = false;
    setVictoryCompletionUI(false);
    saveProgress(state);
    paintHeader();
    paintLesson();
    paintRound();
    setFeedback("Progreso reiniciado.", true);
    nextQuestion();
  });

  el.soundToggleBtn.addEventListener("click", () => {
    state.soundEnabled = !state.soundEnabled;
    paintSoundToggle();
    if (state.soundEnabled) {
      playTapSound();
    }
  });

  if (el.devLevelGoBtn) {
    el.devLevelGoBtn.addEventListener("click", jumpToLevelForReview);
  }

  document.querySelectorAll(".converterColumn[data-practice-field]").forEach((col) => {
    col.addEventListener("click", () => {
      if (!practicePreferOnScreenKeys()) return;
      const f = col.dataset.practiceField;
      if (f === "arabic" || f === "roman") setPracticeKeyTarget(f);
    });
  });

  el.arabicInput?.addEventListener("focus", () => {
    if (practicePreferOnScreenKeys()) setPracticeKeyTarget("arabic");
  });
  el.romanInput?.addEventListener("focus", () => {
    if (practicePreferOnScreenKeys()) setPracticeKeyTarget("roman");
  });

  el.arabicInput?.addEventListener("input", () => {
    if (practiceInputClearSuppressed) return;
    clearPracticeConvertResult();
  });
  el.romanInput?.addEventListener("input", () => {
    if (practiceInputClearSuppressed) return;
    clearPracticeConvertResult();
  });

  el.toRomanBtn.addEventListener("click", () => {
    if (practicePreferOnScreenKeys()) setPracticeKeyTarget("arabic");
    const value = Number(el.arabicInput.value);
    const result = toRoman(value);
    if (result) setPracticeConvertResult(`${value} = ${result}`, "ok");
    else setPracticeConvertResult("Número inválido (1-3999).", "err");
    practiceInputClearSuppressed = true;
    try {
      clearPracticeInputsOnly();
      el.arabicInput?.focus();
    } finally {
      practiceInputClearSuppressed = false;
    }
  });

  el.toArabicBtn.addEventListener("click", () => {
    if (practicePreferOnScreenKeys()) setPracticeKeyTarget("roman");
    const value = el.romanInput.value;
    const result = toArabic(value);
    if (result) setPracticeConvertResult(`${value.toUpperCase()} = ${result}`, "ok");
    else setPracticeConvertResult("Romano inválido.", "err");
    practiceInputClearSuppressed = true;
    try {
      clearPracticeInputsOnly();
      el.romanInput?.focus();
    } finally {
      practiceInputClearSuppressed = false;
    }
  });
}

async function boot() {
  await initLevelTable();
  preloadLobbyEntranceAudio();
  preloadLobbyInstructionAudio();
  fillDevLevelSelect();
  bindEvents();
  state.appShell = "lobby";
  paintShell();
  paintLobbyAlbumPick();
  playLobbyEntranceSound();
  if (typeof window.matchMedia === "function") {
    window.matchMedia("(max-width: 640px)").addEventListener("change", paintLessonVisibility);
    const refreshPracticeKeys = () => {
      if (state.appShell === "practice") paintPracticeInputMode();
    };
    window.matchMedia("(max-width: 896px)").addEventListener("change", refreshPracticeKeys);
    window.matchMedia("(pointer: coarse)").addEventListener("change", refreshPracticeKeys);
  }
}

boot();
