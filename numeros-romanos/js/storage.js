import { STORAGE_KEY, STORAGE_KEY_ALBUM_REWARD, TOTAL_LEVELS } from "./constants.js";
import { clamp } from "./utils.js";

function readAlbumRewardPreference() {
  try {
    const v = localStorage.getItem(STORAGE_KEY_ALBUM_REWARD);
    if (v === "dec") return "dec";
    if (v === "rom") return "rom";
    if (v === "random") {
      try {
        localStorage.setItem(STORAGE_KEY_ALBUM_REWARD, "rom");
      } catch (_) {
        /* ignore */
      }
      return "rom";
    }
  } catch (_) {
    /* ignore */
  }
  return "rom";
}

export function saveAlbumRewardPreference(pref) {
  if (pref !== "rom" && pref !== "dec") return;
  try {
    localStorage.setItem(STORAGE_KEY_ALBUM_REWARD, pref);
  } catch (_) {
    /* ignore */
  }
}

export function loadProgress() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return {
      level: clamp(Number(parsed.level) || 1, 1, TOTAL_LEVELS),
      score: Number(parsed.score) || 0,
      albumRewardPreference: readAlbumRewardPreference()
    };
  } catch {
    return { level: 1, score: 0, albumRewardPreference: readAlbumRewardPreference() };
  }
}

export function saveProgress(currentState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      level: currentState.level,
      score: currentState.score
    }));
  } catch (_) {
    /* Cuota llena o modo privado: el juego puede seguir sin persistir */
  }
}
