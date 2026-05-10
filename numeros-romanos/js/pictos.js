import { PICTO_DIR } from "./constants.js";

export function pictoImgHtml(letter, className = "symbolPicto") {
  const L = String(letter).toUpperCase();
  return `<img class="${className}" src="${PICTO_DIR}/${L}.svg" alt="" width="56" height="56" decoding="sync" fetchpriority="high" />`;
}
