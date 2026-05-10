import { randomInt } from "./utils.js";

/**
 * Pista histórica sin cifras arábigas: sirve junto al romano (toArabic) o antes de pedir el romano (toRoman).
 * Así el enunciado no regala la respuesta en arábigo.
 */
const YEAR_CONTEXT_SPOILER_FREE = {
  395:
    "Muere Teodosio y el Imperio romano queda repartido entre sus hijos: Arcadio en Oriente y Honorio en Occidente.",
  476:
    "Caída de Rómulo Augústulo: desaparece el emperador romano en Occidente y entran los jefes germánicos.",
  800:
    "Coronación de Carlomagno como emperador en el norte de Europa (Imperio carolingio).",
  1066:
    "Batalla de Hastings: Guillermo el Conquistador derrota al último rey anglosajón y cambia Inglaterra.",
  1254:
    "Segundo Concilio de Lyon y cruzadas tardías; Europa medieval en pleno conflicto entre papas y reyes.",
  1492:
    "Llegada de Colón al Caribe: empiezan los viajes que unen Europa con América.",
  1500:
    "Alrededor del 1500 se estudia el Renacimiento pleno (Leonardo, Miguel Ángel, grandes cambios culturales).",
  1776:
    "Declaración de Independencia de Estados Unidos frente a Gran Bretaña.",
  1810:
    "En el mes de mayo, en Buenos Aires y en otras ciudades de América se formaron juntas de gobierno: fueron pasos hacia la independencia.",
  1886:
    "Se inaugura la Estatua de la Libertad en Nueva York; ferrocarriles y ciudades industriales en el mundo.",
  1945:
    "Rendición de la Alemania nazi en Europa y bombardeos atómicos sobre Japón: cierra la Segunda Guerra Mundial en el Atlántico y el Pacífico.",
  1998:
    "Mundial de fútbol en Francia y finales del siglo XX que muchos adultos recuerdan.",
  2000:
    "Celebración del nuevo milenio en todo el mundo y cambio de siglo simbólico.",
  2024:
    "Fecha reciente que aparece en calendarios y noticias actuales."
};

export function getYearContextOnly(year) {
  const fact = YEAR_CONTEXT_SPOILER_FREE[year];
  if (fact) return fact;
  return "En libros de historia aparece a menudo una fecha de este periodo.";
}

const EVERYDAY_TO_ROMAN = [
  (x) => `En la feria del colegio vendieron ${x} entradas. Tocá la opción en números romanos.`,
  (x) => `El equipo sumó ${x} puntos. Tocá cómo se escribe en romano.`,
  (x) => `En la mesa hay ${x} platos. Tocá el número en romano.`,
  (x) => `Una vitrina tiene ${x} figuritas. Elegí la opción en romano.`,
  (x) => `El colectivo llevaba ${x} pasajeros. Tocá en romano.`,
  (x) => `Para el mural pegaron ${x} estrellas. Tocá la opción correcta en romano.`,
  (x) => `En el zoológico de juguete hay ${x} animales. Tocá en números romanos.`
];

const EVERYDAY_TO_ARABIC = [
  (rom) => `En un cartel del museo aparece ${rom}. Tocá cuánto es en arábigo.`,
  (rom) => `En las noticias del mes la fecha salió escrita ${rom}. Tocá el número arábigo.`,
  (rom) => `En la puerta de un cine dice sala ${rom}. Tocá el número arábigo.`,
  (rom) => `Un libro numera el capítulo ${rom}. Tocá el valor en arábigo.`,
  (rom) => `En un reloj grabado lee ${rom}. Tocá cuánto es en arábigo.`
];

export function pickEverydayToRomanPrompt(n) {
  return EVERYDAY_TO_ROMAN[randomInt(0, EVERYDAY_TO_ROMAN.length - 1)](n);
}

/**
 * Contextos cotidianos para pasar romano → arábigo.
 * Si el número cae en años de la pandemia de COVID-19, a veces sale un enunciado sobre eso
 * (solo cuando el año coincide con la respuesta).
 */
export function pickEverydayToArabicPrompt(n, r) {
  const pool = [...EVERYDAY_TO_ARABIC];
  if (n >= 2020 && n <= 2023) {
    pool.push(
      (rom) =>
        `En clase hablaron de la pandemia de COVID-19 y en el material aparece el año ${rom}. Tocá el número arábigo.`
    );
  }
  return pool[randomInt(0, pool.length - 1)](r);
}

const HISTORIC_TO_ROMAN = [
  (intro, x) => `${intro} ¿Cómo se escribe el año ${x} en números romanos? Tocá la opción.`,
  (intro, x) => `${intro} Pasá el año ${x} a romano. Tocá la respuesta.`,
  (intro, x) => `${intro} El año ${x} en romano: tocá cuál es.`
];

const HISTORIC_TO_ARABIC = [
  (intro, rom) => `${intro} En un texto aparece el año en romano: ${rom}. Tocá el arábigo.`,
  (intro, rom) => `${intro} Un grabado dice ${rom}. Tocá el año en arábigo.`,
  (intro, rom) => `${intro} En el libro está ${rom}. Tocá el número arábigo.`
];

export function pickHistoricToRomanPrompt(n) {
  const intro = getYearContextOnly(n);
  return HISTORIC_TO_ROMAN[randomInt(0, HISTORIC_TO_ROMAN.length - 1)](intro, n);
}

export function pickHistoricToArabicPrompt(n, r) {
  const intro = getYearContextOnly(n);
  return HISTORIC_TO_ARABIC[randomInt(0, HISTORIC_TO_ARABIC.length - 1)](intro, r);
}
