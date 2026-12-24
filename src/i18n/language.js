/**
 * Which language the site shows, and the small helpers that depend on it.
 *
 * Nothing here touches React or the page, so the tests can run it directly.
 */
import { STRINGS } from "./strings.js";

export const LANGUAGES = ["en", "es"];
export const DEFAULT_LANGUAGE = "en";

/** Each language's name, written in that language (shown on the switch). */
export const LANGUAGE_NAMES = { en: "English", es: "Español" };
export const SWITCH_LABELS = {
  en: "View this site in English",
  es: "Ver este sitio en español",
};

const STORAGE_KEY = "family-tree-language";

export function isLanguage(value) {
  return LANGUAGES.includes(value);
}

/**
 * The language to open the site in.
 * A choice the visitor made with the switch wins. Otherwise the site follows
 * the phone or browser: Spanish if its first language is Spanish, English if not.
 */
export function pickLanguage(saved, deviceLanguages = []) {
  if (isLanguage(saved)) return saved;
  const list = Array.isArray(deviceLanguages) ? deviceLanguages : [deviceLanguages];
  const first = list.find((l) => typeof l === "string" && l.trim());
  return first && /^es([-_]|$)/i.test(first.trim()) ? "es" : DEFAULT_LANGUAGE;
}

/** The languages the phone or browser is set to, most preferred first. */
export function getDeviceLanguages() {
  if (typeof navigator === "undefined") return [];
  if (Array.isArray(navigator.languages) && navigator.languages.length > 0) {
    return [...navigator.languages];
  }
  return navigator.language ? [navigator.language] : [];
}

export function loadSavedLanguage() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function saveLanguage(lang) {
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Not remembered: the site still switches for this visit.
  }
}

/** Look up a piece of text and fill in its {curly} words. */
export function translate(lang, key, vars) {
  const table = STRINGS[lang] || STRINGS[DEFAULT_LANGUAGE];
  const text = table[key] ?? STRINGS[DEFAULT_LANGUAGE][key] ?? key;
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (whole, name) =>
    Object.hasOwn(vars, name) ? String(vars[name]) : whole
  );
}

// === Names ===
// Names are shown exactly as they are stored. The one exception is the
// placeholder for a relative whose first name nobody remembers.

const UNKNOWN_FIRST_NAME = "Unknown";

/** The placeholder for someone whose name isn't known. */
export function unknownName(lang, gender) {
  if (lang === "es") return gender === "female" ? "Desconocida" : "Desconocido";
  return UNKNOWN_FIRST_NAME;
}

/** A person's first name as shown on the site. */
export function firstNameFor(person, lang) {
  return person.firstName === UNKNOWN_FIRST_NAME
    ? unknownName(lang, person.gender)
    : person.firstName;
}

// === Marriages ===

const SPANISH_ORDINALS = ["Primer", "Segundo", "Tercer", "Cuarto", "Quinto"];

function englishOrdinal(n) {
  const lastTwo = n % 100;
  if (lastTwo >= 11 && lastTwo <= 13) return `${n}th`;
  return `${n}${["th", "st", "nd", "rd"][n % 10] || "th"}`;
}

/** "1st Marriage" / "Primer matrimonio". `index` counts from 0. */
export function marriageLabel(lang, index) {
  const n = index + 1;
  if (lang === "es") {
    return SPANISH_ORDINALS[index]
      ? `${SPANISH_ORDINALS[index]} matrimonio`
      : `Matrimonio n.º ${n}`;
  }
  return `${englishOrdinal(n)} Marriage`;
}

// === Search ===

/** Lower-case and drop accents, so "José" finds "Jose" and "nunez" finds "Nuñez". */
export function searchKey(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}
