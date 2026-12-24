import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import process from "node:process";

import { STRINGS } from "../src/i18n/strings.js";
import {
  LANGUAGES,
  LANGUAGE_NAMES,
  SWITCH_LABELS,
  pickLanguage,
  translate,
  unknownName,
  firstNameFor,
  marriageLabel,
  searchKey,
} from "../src/i18n/language.js";

const people = JSON.parse(readFileSync(new URL("../src/data/people.json", import.meta.url)));

const placeholders = (text) => (text.match(/\{\w+\}/g) || []).sort();

// === The site's own text ===

test("English and Spanish have the same pieces of text", () => {
  assert.deepEqual(Object.keys(STRINGS.es).sort(), Object.keys(STRINGS.en).sort());
});

test("no piece of text is empty, and the fill-in words match", () => {
  for (const key of Object.keys(STRINGS.en)) {
    for (const lang of LANGUAGES) {
      const text = STRINGS[lang][key];
      assert.ok(typeof text === "string" && text.trim(), `${lang} "${key}" is empty`);
    }
    assert.deepEqual(
      placeholders(STRINGS.es[key]),
      placeholders(STRINGS.en[key]),
      `"${key}" has different {fill-in} words in Spanish`
    );
  }
});

test("the one-line hint above the tree is no longer in Spanish than in English", () => {
  assert.ok(STRINGS.es["tree.hint"].length <= STRINGS.en["tree.hint"].length);
});

test("every language has a name and a label for the switch", () => {
  for (const lang of LANGUAGES) {
    assert.ok(STRINGS[lang], `no text for ${lang}`);
    assert.ok(LANGUAGE_NAMES[lang]);
    assert.ok(SWITCH_LABELS[lang]);
  }
});

test("translate fills in names and falls back safely", () => {
  assert.equal(translate("en", "tree.sendCorrection", { owner: "Steven" }), "Send Steven a correction");
  assert.equal(translate("es", "tree.sendCorrection", { owner: "Steven" }), "Enviar una corrección a Steven");
  assert.equal(translate("es", "profile.born", { year: 1952 }), "Nació en 1952");
  // A language or key we don't have never shows a blank.
  assert.equal(translate("fr", "tree.search"), "Search");
  assert.equal(translate("es", "no.such.key"), "no.such.key");
  // A missing fill-in is left visible rather than dropped.
  assert.equal(translate("en", "profile.born", {}), "Born {year}");
});

// === Which language the site opens in ===

test("the site follows the phone: Spanish if it is set to Spanish, English if not", () => {
  assert.equal(pickLanguage(null, ["es-PE", "en-US"]), "es");
  assert.equal(pickLanguage(null, ["es"]), "es");
  assert.equal(pickLanguage(null, ["ES-419"]), "es");
  assert.equal(pickLanguage(null, ["es_US"]), "es");
  assert.equal(pickLanguage(null, ["en-US", "es-PE"]), "en");
  assert.equal(pickLanguage(null, ["pt-BR"]), "en");
  assert.equal(pickLanguage(null, ["est"]), "en");
  assert.equal(pickLanguage(null, []), "en");
  assert.equal(pickLanguage(null, undefined), "en");
  assert.equal(pickLanguage(undefined, "es-MX"), "es");
  assert.equal(pickLanguage(null, ["", "es-PE"]), "es");
});

test("a choice made with the switch wins over the phone", () => {
  assert.equal(pickLanguage("en", ["es-PE"]), "en");
  assert.equal(pickLanguage("es", ["en-US"]), "es");
  // Anything else that ends up saved is ignored.
  assert.equal(pickLanguage("fr", ["es-PE"]), "es");
  assert.equal(pickLanguage("", ["en-US"]), "en");
});

// === Names, marriages, search ===

test("names stay as stored; only the Unknown placeholder is put into Spanish", () => {
  for (const p of Object.values(people)) {
    assert.equal(firstNameFor(p, "en"), p.firstName);
    if (p.firstName !== "Unknown") assert.equal(firstNameFor(p, "es"), p.firstName);
  }
  assert.equal(firstNameFor(people["wife-mayo"], "es"), "Desconocida");
  assert.equal(firstNameFor(people["mr-nevado"], "es"), "Desconocido");
  assert.equal(unknownName("en", "female"), "Unknown");
  assert.equal(unknownName("es"), "Desconocido");
});

test("marriages are numbered properly in both languages", () => {
  assert.deepEqual([0, 1, 2, 3, 10, 20].map((i) => marriageLabel("en", i)), [
    "1st Marriage",
    "2nd Marriage",
    "3rd Marriage",
    "4th Marriage",
    "11th Marriage",
    "21st Marriage",
  ]);
  assert.deepEqual([0, 1, 2, 5].map((i) => marriageLabel("es", i)), [
    "Primer matrimonio",
    "Segundo matrimonio",
    "Tercer matrimonio",
    "Matrimonio n.º 6",
  ]);
});

test("search ignores accents and capitals", () => {
  assert.equal(searchKey("José"), searchKey("jose"));
  assert.equal(searchKey("Nuñez"), "nunez");
  assert.equal(searchKey("VÍCTOR"), "victor");
  assert.equal(searchKey(null), "");
});

// === The Spanish write-ups in people.json ===

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function countWord(text, word) {
  const re = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(word)}(?![\\p{L}\\p{N}])`, "gu");
  return (text.match(re) || []).length;
}

/** Every word that is part of somebody's name, plus places the write-ups mention. */
function nameWords() {
  const words = new Set(["Lima"]);
  for (const p of Object.values(people)) {
    for (const field of ["firstName", "middleName", "lastName", "nickname"]) {
      for (const word of String(p[field] || "").split(/\s+/)) {
        if (word && word !== "Unknown") words.add(word);
      }
    }
  }
  return [...words];
}

const NUMBER_WORDS = [
  ["two", "dos"],
  ["three", "tres"],
  ["four", "cuatro"],
  ["five", "cinco"],
  ["six", "seis"],
  ["seven", "siete"],
  ["eight", "ocho"],
  ["nine", "nueve"],
  ["ten", "diez"],
];

const ENGLISH_LEFTOVERS =
  /\b(and|of|the|with|wife|husband|daughter|mother|father|married|children|known|siblings?)\b/i;

/** Reasons a Spanish write-up may no longer say what the English one says. */
function writeUpProblems() {
  const names = nameWords();
  const problems = [];
  for (const p of Object.values(people)) {
    if (!p.bio || !p.bioEs) continue;
    const note = (what) => problems.push(`${p.id}: ${what}`);

    for (const name of names) {
      const en = countWord(p.bio, name);
      const es = countWord(p.bioEs, name);
      if (en !== es) note(`"${name}" appears ${en} time(s) in English and ${es} in Spanish`);
    }
    const digits = (text) => (text.match(/\d+/g) || []).sort().join(",");
    if (digits(p.bio) !== digits(p.bioEs)) note("the numbers differ");
    for (const [en, es] of NUMBER_WORDS) {
      if (countWord(p.bio.toLowerCase(), en) !== countWord(p.bioEs.toLowerCase(), es)) {
        note(`"${en}" and "${es}" don't match up`);
      }
    }
    if (countWord(p.bio, "Jr") !== countWord(p.bioEs, "Jr")) note('"Jr." differs');
    // "Mr. Nevado" becomes "Sr. Nevado"; "Jorge Sr." stays as written.
    if (countWord(p.bio, "Sr") + countWord(p.bio, "Mr") !== countWord(p.bioEs, "Sr")) {
      note('"Sr." differs');
    }
    const leftover = p.bioEs.match(ENGLISH_LEFTOVERS);
    if (leftover) note(`the Spanish still has the English word "${leftover[0]}"`);
    if (p.bioEs === p.bio) note("the Spanish is the same as the English");
  }
  return problems;
}

test("a Spanish write-up, where there is one, is real text", () => {
  for (const p of Object.values(people)) {
    if (p.bioEs === undefined) continue;
    assert.ok(typeof p.bioEs === "string" && p.bioEs.trim(), `${p.id}: bioEs is empty`);
    assert.equal(p.bioEs, p.bioEs.trim(), `${p.id}: bioEs has stray spaces around it`);
  }
});

/*
 * This one never stops a deploy: a person without "bioEs" simply shows the
 * English write-up on the Spanish site. It lists what to look at, and
 * `STRICT_TRANSLATIONS=1 npm test` turns the list into a failure.
 */
test("Spanish write-ups keep the names and numbers of the English ones", (t) => {
  const untranslated = Object.values(people)
    .filter((p) => p.bio && !p.bioEs)
    .map((p) => `${p.id}: no Spanish write-up yet (the English one shows instead)`);
  const problems = [...untranslated, ...writeUpProblems()];
  for (const problem of problems) t.diagnostic(`Check the Spanish: ${problem}`);
  if (process.env.STRICT_TRANSLATIONS) assert.deepEqual(problems, []);
});
