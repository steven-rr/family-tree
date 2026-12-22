/**
 * Turns one accepted suggestion into changes to the tree data.
 *
 * Shared by the website (review page and preview) and the Supabase
 * server function that commits accepted changes, so both apply a
 * suggestion exactly the same way. Plain JavaScript with no imports.
 *
 * A tree is { people, unions } in the same shape as people.json and
 * unions.json. Functions here never change the tree they are given;
 * they return a new one.
 *
 * Suggestion shape (fields used here):
 *   type: "correction" | "new_person" | "photo" | "note"
 *   personId: the profile the suggestion was made from
 *   changes: { field: newValue }             (correction)
 *   newPerson: { firstName, lastName, ... }  (new_person)
 *   relation: { kind: "child" | "spouse", unionId? }  (new_person)
 */

export const EDITABLE_FIELDS = [
  "firstName",
  "middleName",
  "lastName",
  "nickname",
  "gender",
  "birthYear",
  "deathYear",
  "bio",
];

export const FIELD_LABELS = {
  firstName: "First name",
  middleName: "Middle name",
  lastName: "Last name",
  nickname: "Nickname",
  gender: "Gender",
  birthYear: "Birth year",
  deathYear: "Death year",
  bio: "About",
  photo: "Photo",
};

export const LIMITS = {
  name: 80,
  relation: 120,
  shortField: 80,
  bio: 2000,
  source: 1000,
  note: 2000,
  photoBytes: 2 * 1024 * 1024,
};

const YEAR_FIELDS = new Set(["birthYear", "deathYear"]);

/** Clean one field value: trim text, turn blanks into null, years into numbers. */
export function normalizeValue(field, value) {
  if (value === undefined || value === null) return null;
  if (YEAR_FIELDS.has(field)) {
    const text = String(value).trim();
    if (text === "") return null;
    const year = Number(text);
    if (!Number.isInteger(year)) throw new Error(`${FIELD_LABELS[field]} must be a whole year`);
    return year;
  }
  if (field === "gender") {
    const g = String(value).trim().toLowerCase();
    if (g !== "male" && g !== "female") throw new Error("Gender must be male or female");
    return g;
  }
  const text = String(value).trim();
  return text === "" ? null : text;
}

/** Make an id like "maria-rivadeneira" that is not already taken. */
export function makePersonId(people, firstName, lastName) {
  const base =
    `${firstName || ""} ${lastName || ""}`
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "person";
  let id = base;
  let n = 2;
  while (people[id]) id = `${base}-${n++}`;
  return id;
}

function unionsOf(unions, personId) {
  return Object.values(unions).filter(
    (u) => u.partner1 === personId || u.partner2 === personId
  );
}

function clone(tree) {
  return JSON.parse(JSON.stringify(tree));
}

/** Check a suggestion before it is saved. Throws an Error with a readable message. */
export function validateSuggestion(tree, s) {
  const tooLong = (value, max, label) => {
    if (value && String(value).length > max) throw new Error(`${label} is too long`);
  };
  if (!s || typeof s !== "object") throw new Error("Empty suggestion");
  const submitter = s.submitter || {};
  if (!String(submitter.name || "").trim()) throw new Error("Please add your name");
  if (!String(submitter.relation || "").trim()) throw new Error("Please say how you're related");
  tooLong(submitter.name, LIMITS.name, "Your name");
  tooLong(submitter.relation, LIMITS.relation, "How you're related");
  tooLong(s.source, LIMITS.source, "Where you know this from");
  tooLong(s.note, LIMITS.note, "Note");
  if (!tree.people[s.personId]) throw new Error("That person isn't in the tree");

  if (s.type === "correction") {
    const fields = Object.keys(s.changes || {});
    if (fields.length === 0) throw new Error("Change at least one field");
    for (const f of fields) {
      if (!EDITABLE_FIELDS.includes(f)) throw new Error(`Can't change ${f}`);
      normalizeValue(f, s.changes[f]);
      tooLong(s.changes[f], f === "bio" ? LIMITS.bio : LIMITS.shortField, FIELD_LABELS[f]);
    }
  } else if (s.type === "new_person") {
    const p = s.newPerson || {};
    if (!String(p.firstName || "").trim()) throw new Error("Please add the new person's first name");
    for (const f of EDITABLE_FIELDS) {
      normalizeValue(f, f === "gender" ? p.gender || "male" : p[f]);
      tooLong(p[f], f === "bio" ? LIMITS.bio : LIMITS.shortField, FIELD_LABELS[f]);
    }
    const kind = s.relation && s.relation.kind;
    if (kind !== "child" && kind !== "spouse") throw new Error("Say whether they're a child or a spouse");
    if (kind === "child") {
      const options = unionsOf(tree.unions, s.personId);
      const chosen = s.relation.unionId;
      if (chosen && chosen !== "new" && !options.some((u) => u.id === chosen)) {
        throw new Error("Pick which partner is the other parent");
      }
      if (!chosen && options.length > 1) throw new Error("Pick which partner is the other parent");
    }
  } else if (s.type === "photo") {
    if (!s.hasPhoto) throw new Error("Please choose a photo");
  } else if (s.type === "note") {
    if (!String(s.note || "").trim()) throw new Error("Please write what should change");
  } else {
    throw new Error("Unknown kind of suggestion");
  }
}

/**
 * Apply an accepted suggestion. Returns { tree, summary, newPersonId? }.
 * For a photo, pass options.photoPath: where the accepted photo now lives.
 */
export function applySuggestion(tree, s, options = {}) {
  validateSuggestion(tree, s);
  const next = clone(tree);
  const target = next.people[s.personId];

  if (s.type === "correction") {
    for (const [field, value] of Object.entries(s.changes)) {
      target[field] = normalizeValue(field, value);
    }
    return { tree: next, summary: `Update ${s.personId}: ${Object.keys(s.changes).join(", ")}` };
  }

  if (s.type === "new_person") {
    const p = s.newPerson;
    const id = makePersonId(next.people, p.firstName, p.lastName);
    const person = { id };
    for (const f of EDITABLE_FIELDS) {
      person[f] = normalizeValue(f, f === "gender" ? p.gender || "male" : p[f]);
    }
    if (person.lastName === null) person.lastName = "";
    if (person.middleName === null) delete person.middleName;
    if (person.nickname === null) delete person.nickname;
    person.photo = null;
    next.people[id] = person;

    if (s.relation.kind === "spouse") {
      const unionId = `union-${s.personId}-${id}`;
      next.unions[unionId] = { id: unionId, partner1: s.personId, partner2: id, children: [] };
      return { tree: next, summary: `Add ${id} as partner of ${s.personId}`, newPersonId: id };
    }

    // Child: use the chosen union, the only union, or a new one with an unknown partner.
    const options = unionsOf(next.unions, s.personId);
    let union = null;
    if (s.relation.unionId && s.relation.unionId !== "new") {
      union = next.unions[s.relation.unionId];
    } else if (!s.relation.unionId && options.length === 1) {
      union = options[0];
    }
    if (!union) {
      const parent = next.people[s.personId];
      const partnerId = makePersonId(next.people, "unknown", `${s.personId}-partner`);
      next.people[partnerId] = {
        id: partnerId,
        firstName: "Unknown",
        lastName: "",
        gender: parent.gender === "male" ? "female" : "male",
        birthYear: null,
        deathYear: null,
        bio: `Partner of ${[parent.firstName, parent.lastName].filter(Boolean).join(" ")}. Name unknown.`,
        photo: null,
      };
      const unionId = `union-${s.personId}-${partnerId}`;
      union = { id: unionId, partner1: s.personId, partner2: partnerId, children: [] };
      next.unions[unionId] = union;
    }
    union.children.push(id);
    return { tree: next, summary: `Add ${id} as child of ${s.personId}`, newPersonId: id };
  }

  if (s.type === "photo") {
    if (!options.photoPath) throw new Error("No photo path given");
    target.photo = options.photoPath;
    return { tree: next, summary: `Add photo for ${s.personId}` };
  }

  // A note changes nothing automatically; Steven edits the tree by hand if needed.
  return { tree: next, summary: `Note about ${s.personId}`, noChange: true };
}

/** Rows of { label, current, proposed } for the review page. */
export function describeSuggestion(tree, s) {
  const person = tree.people[s.personId] || {};
  const show = (v) => (v === null || v === undefined || v === "" ? "—" : String(v));
  if (s.type === "correction") {
    return Object.entries(s.changes || {}).map(([f, v]) => ({
      label: FIELD_LABELS[f] || f,
      current: show(person[f]),
      proposed: show(v),
    }));
  }
  if (s.type === "new_person") {
    const p = s.newPerson || {};
    const rows = EDITABLE_FIELDS.filter((f) => p[f] !== undefined && p[f] !== null && p[f] !== "").map(
      (f) => ({ label: FIELD_LABELS[f], current: "—", proposed: show(p[f]) })
    );
    const parentName = [person.firstName, person.lastName].filter(Boolean).join(" ");
    let relation = `Spouse or partner of ${parentName}`;
    if (s.relation && s.relation.kind === "child") {
      relation = `Child of ${parentName}`;
      const u = s.relation.unionId && tree.unions[s.relation.unionId];
      if (u) {
        const otherId = u.partner1 === s.personId ? u.partner2 : u.partner1;
        const other = tree.people[otherId];
        if (other) relation += ` and ${[other.firstName, other.lastName].filter(Boolean).join(" ")}`;
      } else if (s.relation.unionId === "new") {
        relation += " and a partner not in the tree";
      }
    }
    rows.push({ label: "Relationship", current: "—", proposed: relation });
    return rows;
  }
  if (s.type === "photo") {
    return [{ label: "Photo", current: person.photo ? "Has a photo" : "No photo", proposed: "New photo" }];
  }
  return [];
}
