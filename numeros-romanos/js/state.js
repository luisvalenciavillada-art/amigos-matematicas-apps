import { loadProgress } from "./storage.js";

export const state = {
  ...loadProgress(),
  /** lobby | practice | game — una sola vista a la vez */
  appShell: "lobby",
  mode: "mixed",
  stage: "lesson",
  answered: 0,
  correct: 0,
  current: null,
  typedAnswer: "",
  soundEnabled: true,
  lastQuestionKey: null,
  lessonCollapsed: true,
  streak: 0,
  /** Evita doble envío al tocar dos botones seguidos. */
  inputLocked: false,
  /** Tras completar el último nivel: no pisar el mensaje largo con «Lee la lección…». */
  suppressLessonFeedbackOnce: false,
  /** Pantalla reducida: sin lección, pregunta ni modo libre del quiz. */
  showVictoryCompletionUI: false
};
