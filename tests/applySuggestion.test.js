import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  applySuggestion,
  validateSuggestion,
  describeSuggestion,
  makePersonId,
} from "../supabase/functions/_shared/applySuggestion.js";

const tree = {
  people: JSON.parse(readFileSync(new URL("../src/data/people.json", import.meta.url))),
  unions: JSON.parse(readFileSync(new URL("../src/data/unions.json", import.meta.url))),
};
const submitter = { name: "Test Relative", relation: "cousin" };

test("a correction changes only the named fields and leaves the input alone", () => {
  const before = JSON.stringify(tree);
  const { tree: next } = applySuggestion(tree, {
    type: "correction",
    personId: "mayo-rivadeneira",
    changes: { birthYear: "1930", nickname: "Mayito" },
    submitter,
  });
  assert.equal(next.people["mayo-rivadeneira"].birthYear, 1930);
  assert.equal(next.people["mayo-rivadeneira"].nickname, "Mayito");
  assert.equal(next.people["mayo-rivadeneira"].firstName, "Amaro");
  assert.equal(JSON.stringify(tree), before);
});

test("a blank field in a correction clears it", () => {
  const { tree: next } = applySuggestion(tree, {
    type: "correction",
    personId: "mayo-rivadeneira",
    changes: { nickname: "" },
    submitter,
  });
  assert.equal(next.people["mayo-rivadeneira"].nickname, null);
});

test("a bad year is refused", () => {
  assert.throws(
    () => validateSuggestion(tree, { type: "correction", personId: "mayo-rivadeneira", changes: { birthYear: "about 1930" }, submitter }),
    /whole year/
  );
});

test("a suggestion needs the submitter's name and relation", () => {
  assert.throws(
    () => validateSuggestion(tree, { type: "note", personId: "mayo-rivadeneira", note: "hi", submitter: { name: "", relation: "x" } }),
    /your name/
  );
});

test("a new spouse gets a new union", () => {
  const { tree: next, newPersonId } = applySuggestion(tree, {
    type: "new_person",
    personId: "dante",
    newPerson: { firstName: "Ana", lastName: "Pérez", gender: "female" },
    relation: { kind: "spouse" },
    submitter,
  });
  assert.equal(newPersonId, "ana-perez");
  const u = next.unions["union-dante-ana-perez"];
  assert.deepEqual([u.partner1, u.partner2, u.children], ["dante", "ana-perez", []]);
});

test("a new child of someone with two marriages needs the other parent", () => {
  assert.throws(
    () =>
      validateSuggestion(tree, {
        type: "new_person",
        personId: "victor-rivadeneira",
        newPerson: { firstName: "X" },
        relation: { kind: "child" },
        submitter,
      }),
    /other parent/
  );
  const { tree: next, newPersonId } = applySuggestion(tree, {
    type: "new_person",
    personId: "victor-rivadeneira",
    newPerson: { firstName: "X", lastName: "Rivadeneira" },
    relation: { kind: "child", unionId: "union-victor-osorio" },
    submitter,
  });
  assert.ok(next.unions["union-victor-osorio"].children.includes(newPersonId));
});

test("a child of someone with no union gets an unknown other parent", () => {
  const childless = Object.keys(tree.people).find(
    (id) => !Object.values(tree.unions).some((u) => u.partner1 === id || u.partner2 === id)
  );
  const { tree: next, newPersonId } = applySuggestion(tree, {
    type: "new_person",
    personId: childless,
    newPerson: { firstName: "Baby" },
    relation: { kind: "child" },
    submitter,
  });
  const u = Object.values(next.unions).find((x) => x.children.includes(newPersonId));
  assert.equal(u.partner1, childless);
  assert.equal(next.people[u.partner2].firstName, "Unknown");
});

test("ids never collide", () => {
  assert.equal(makePersonId({ "ana-perez": {} }, "Ana", "Pérez"), "ana-perez-2");
});

test("a photo sets the photo path", () => {
  const { tree: next } = applySuggestion(
    tree,
    { type: "photo", personId: "dante", hasPhoto: true, submitter },
    { photoPath: "photos/dante.jpg" }
  );
  assert.equal(next.people.dante.photo, "photos/dante.jpg");
});

test("a note changes nothing", () => {
  const result = applySuggestion(tree, { type: "note", personId: "dante", note: "Check his spelling", submitter });
  assert.equal(result.noChange, true);
  assert.deepEqual(result.tree, tree);
});

test("the review page can describe each kind", () => {
  const rows = describeSuggestion(tree, { type: "correction", personId: "mayo-rivadeneira", changes: { nickname: "M" } });
  assert.deepEqual(rows, [{ label: "Nickname", current: "Mayo", proposed: "M" }]);
});
