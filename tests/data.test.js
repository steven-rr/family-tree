import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const people = JSON.parse(readFileSync(new URL("../src/data/people.json", import.meta.url)));
const unions = JSON.parse(readFileSync(new URL("../src/data/unions.json", import.meta.url)));

test("every person's id matches its key", () => {
  for (const [key, p] of Object.entries(people)) assert.equal(p.id, key);
});

test("every person has a first name and a gender", () => {
  for (const p of Object.values(people)) {
    assert.ok(p.firstName, `${p.id} has no first name`);
    assert.ok(p.gender === "male" || p.gender === "female", `${p.id} has gender ${p.gender}`);
  }
});

test("every union points to people who exist", () => {
  for (const [key, u] of Object.entries(unions)) {
    assert.equal(u.id, key);
    assert.ok(people[u.partner1], `${key}: partner1 ${u.partner1} missing`);
    assert.ok(people[u.partner2], `${key}: partner2 ${u.partner2} missing`);
    for (const c of u.children) assert.ok(people[c], `${key}: child ${c} missing`);
  }
});

test("nobody is listed twice as a child of the same union", () => {
  for (const u of Object.values(unions)) {
    assert.equal(new Set(u.children).size, u.children.length, `${u.id} repeats a child`);
  }
});

test("the root of the tree is there", () => {
  assert.ok(people["victor-rivadeneira"]);
});
