import { state } from "./state.js";
import { randomInt } from "./utils.js";

let audioCtx = null;

/** Carpetas opcionales (incluye typo común `souds`). Archivos: `1`…`10` + extensión. */
const QUIZ_SOUND_DIRS = ["./sounds/", "./souds/"];
const QUIZ_SOUND_EXTS = [".mp3", ".wav", ".ogg", ".m4a"];
const QUIZ_LOSS_IDS = [1, 2, 3, 4, 5];
const QUIZ_WIN_IDS = [6, 7, 8, 9, 10];

function getAudioContext() {
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    audioCtx = new AudioCtx();
  }
  return audioCtx;
}

function playTone({ freq, duration = 0.12, type = "sine", gain = 0.045 }) {
  if (!state.soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === "suspended") ctx.resume();

  const osc = ctx.createOscillator();
  const vol = ctx.createGain();

  osc.type = type;
  osc.frequency.value = freq;
  vol.gain.value = gain;

  osc.connect(vol);
  vol.connect(ctx.destination);
  osc.start();
  vol.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
  osc.stop(ctx.currentTime + duration);
}

function playSynthSuccess() {
  playTone({ freq: 660, duration: 0.08, type: "triangle", gain: 0.05 });
  setTimeout(() => playTone({ freq: 880, duration: 0.11, type: "triangle", gain: 0.05 }), 80);
}

function playSynthError() {
  playTone({ freq: 220, duration: 0.11, type: "sawtooth", gain: 0.04 });
  setTimeout(() => playTone({ freq: 180, duration: 0.12, type: "sawtooth", gain: 0.04 }), 70);
}

/**
 * Intenta reproducir un archivo numerado; si no existe en ninguna carpeta/extensión, usa fallback.
 */
function tryPlayQuizClip(ids, fallbackSynth) {
  if (!state.soundEnabled) return;
  const id = ids[randomInt(0, ids.length - 1)];

  function tryAt(dirIndex, extIndex) {
    if (dirIndex >= QUIZ_SOUND_DIRS.length) {
      fallbackSynth();
      return;
    }
    if (extIndex >= QUIZ_SOUND_EXTS.length) {
      tryAt(dirIndex + 1, 0);
      return;
    }
    const url = `${QUIZ_SOUND_DIRS[dirIndex]}${id}${QUIZ_SOUND_EXTS[extIndex]}`;
    const audio = new Audio(url);
    audio.volume = 0.88;
    audio.preload = "auto";
    audio.addEventListener(
      "error",
      () => {
        tryAt(dirIndex, extIndex + 1);
      },
      { once: true }
    );
    audio.play().catch(() => {});
  }

  tryAt(0, 0);
}

export function playSuccessSound() {
  tryPlayQuizClip(QUIZ_WIN_IDS, playSynthSuccess);
}

export function playErrorSound() {
  tryPlayQuizClip(QUIZ_LOSS_IDS, playSynthError);
}

export function playLevelUpSound() {
  playTone({ freq: 523, duration: 0.09, type: "triangle", gain: 0.05 });
  setTimeout(() => playTone({ freq: 659, duration: 0.09, type: "triangle", gain: 0.05 }), 80);
  setTimeout(() => playTone({ freq: 784, duration: 0.12, type: "triangle", gain: 0.05 }), 160);
}

export function playTapSound() {
  playTone({ freq: 420, duration: 0.045, type: "square", gain: 0.02 });
}

/** Pantalla de inicio (lobby): `entrada.mp3` en `sounds/`. Respeta sonido activado/apagado. */
const LOBBY_ENTRANCE_URL = "./sounds/entrada.mp3";

let lobbyEntranceDone = false;
let lobbyInteractionArmed = false;

/** Un solo elemento para que iOS/Android puedan enlazar bien la reproducción al gesto y no crear buffers nuevos en cada intento. */
let lobbyEntranceAudio = null;

function ensureLobbyEntranceAudio() {
  if (!lobbyEntranceAudio) {
    lobbyEntranceAudio = new Audio(LOBBY_ENTRANCE_URL);
    lobbyEntranceAudio.preload = "auto";
    lobbyEntranceAudio.addEventListener(
      "error",
      () => {
        console.warn(
          "[Romanos Kids] No se cargó sounds/entrada.mp3. Creá la carpeta `sounds` al lado de index.html y colocá ahí entrada.mp3."
        );
      },
      { once: true }
    );
    try {
      lobbyEntranceAudio.load();
    } catch (_) {
      /* ignore */
    }
  }
  return lobbyEntranceAudio;
}

function tryPlayLobbyEntrance(fromUserGesture) {
  if (!state.soundEnabled || lobbyEntranceDone) return;

  const audio = ensureLobbyEntranceAudio();
  audio.volume = 0.62;

  const markDone = () => {
    lobbyEntranceDone = true;
  };

  audio.currentTime = 0;
  const playAttempt = audio.play();

  if (playAttempt === undefined) {
    markDone();
    return;
  }

  playAttempt.then(markDone).catch(() => {
    if (!fromUserGesture) {
      armLobbyEntranceOnFirstInteraction();
      return;
    }
    /**
     * iOS/Safari no permite `play()` fuera de la cadena del gesto del usuario.
     * Los reintentos asíncronos (canplaythrough) por eso quedaban mudos en el celular.
     * Si falla con gesto (archivo aún sin buffer), volvemos a armar para otro toque.
     */
    armLobbyEntranceOnFirstInteraction();
  });
}

function armLobbyEntranceOnFirstInteraction() {
  if (lobbyInteractionArmed || lobbyEntranceDone) return;
  lobbyInteractionArmed = true;

  const optsCap = { capture: true };

  const cleanup = () => {
    window.removeEventListener("pointerdown", onGesture, optsCap);
    window.removeEventListener("touchend", onGesture, optsCap);
    window.removeEventListener("click", onGesture, optsCap);
    window.removeEventListener("keydown", onGesture, optsCap);
    lobbyInteractionArmed = false;
  };

  const onGesture = () => {
    if (lobbyEntranceDone) {
      cleanup();
      return;
    }
    cleanup();
    tryPlayLobbyEntrance(true);
  };

  /**
   * Un solo tipo de evento por gesto evita que touchstart consuma el intento antes que el audio.
   * `touchend` va bien en Safari iOS; `pointerdown` cubre mouse y pen.
   */
  window.addEventListener("pointerdown", onGesture, optsCap);
  window.addEventListener("touchend", onGesture, optsCap);
  window.addEventListener("click", onGesture, optsCap);
  window.addEventListener("keydown", onGesture, optsCap);
}

/** Llama al cargar el lobby; si el navegador bloquea el audio, se reproduce al primer clic o toque. */
export function playLobbyEntranceSound() {
  lobbyEntranceDone = false;
  tryPlayLobbyEntrance(false);
}

/** Precarga entrada.mp3 lo antes posible (boot) para que el primer toque ya tenga datos. */
export function preloadLobbyEntranceAudio() {
  ensureLobbyEntranceAudio();
}

/** Audio de instrucciones del menú: `instruccion.mp3` en `sounds/` (tocar la portada). */
const LOBBY_INSTRUCTION_URL = "./sounds/instruccion.mp3";

let lobbyInstructionAudio = null;

function ensureLobbyInstructionAudio() {
  if (!lobbyInstructionAudio) {
    lobbyInstructionAudio = new Audio(LOBBY_INSTRUCTION_URL);
    lobbyInstructionAudio.preload = "auto";
    lobbyInstructionAudio.addEventListener(
      "error",
      () => {
        console.warn(
          "[Romanos Kids] No se cargó sounds/instruccion.mp3. Agregá ese archivo en la carpeta `sounds` para el mensaje de instrucciones."
        );
      },
      { once: true }
    );
    try {
      lobbyInstructionAudio.load();
    } catch (_) {
      /* ignore */
    }
  }
  return lobbyInstructionAudio;
}

export function preloadLobbyInstructionAudio() {
  ensureLobbyInstructionAudio();
}

export function playLobbyInstructionSound() {
  if (!state.soundEnabled) return;

  const audio = ensureLobbyInstructionAudio();
  audio.volume = 0.72;
  audio.currentTime = 0;
  audio.play().catch(() => {});
}
