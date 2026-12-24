/**
 * Family Data Model
 *
 * The tree itself lives in two JSON files:
 *   - people.json: one entry per person, keyed by id
 *   - unions.json: marriages/partnerships, each with partner1, partner2 and children
 *
 * Each person has an id, firstName, lastName, gender and optional fields:
 *   - middleName: middle name
 *   - nickname: common nickname shown in quotes
 *   - birthYear / deathYear
 *   - bio: short biography, in English
 *   - bioEs: the same biography in Spanish (if missing, the English one shows)
 *   - photo: path or URL, or null
 *
 * Names are shown as stored in both languages. Only the "Unknown" placeholder
 * first name is put into Spanish, which is why the name helpers take `lang`.
 */

import peopleData from "./people.json";
import unionsData from "./unions.json";
import { DEFAULT_LANGUAGE, firstNameFor, unknownName } from "../i18n/language.js";

export const people = peopleData;
export const unions = unionsData;

// === HELPER FUNCTIONS ===

/** Get a person by ID */
export function getPerson(id) {
  return people[id] || null;
}

/** Get full name (includes middle name if present) */
export function getFullName(personId, lang = DEFAULT_LANGUAGE) {
  const p = people[personId];
  if (!p) return unknownName(lang);
  let name = firstNameFor(p, lang);
  if (p.middleName) name += ` ${p.middleName}`;
  if (p.lastName) name += ` ${p.lastName}`;
  return name.trim();
}

/** Get display name (first name with nickname in parentheses + last name) */
export function getDisplayName(personId, lang = DEFAULT_LANGUAGE) {
  const p = people[personId];
  if (!p) return unknownName(lang);
  let name = firstNameFor(p, lang);
  if (p.nickname) name += ` "${p.nickname}"`;
  if (p.lastName) name += ` ${p.lastName}`;
  return name.trim();
}

/** Get short name (nickname or first name + last name) */
export function getShortName(personId, lang = DEFAULT_LANGUAGE) {
  const p = people[personId];
  if (!p) return unknownName(lang);
  const first = p.nickname || firstNameFor(p, lang);
  if (p.lastName) return `${first} ${p.lastName}`;
  return first;
}

/** Get the short biography in the given language (English if there's no Spanish one yet) */
export function getBio(personId, lang = DEFAULT_LANGUAGE) {
  const p = people[personId];
  if (!p) return "";
  if (lang === "es" && p.bioEs) return p.bioEs;
  return p.bio || "";
}

/** Get all unions a person is part of */
export function getUnionsForPerson(personId) {
  return Object.values(unions).filter(
    (u) => u.partner1 === personId || u.partner2 === personId
  );
}

/** Get partner(s) for a person */
export function getPartners(personId) {
  const personUnions = getUnionsForPerson(personId);
  return personUnions.map((u) => ({
    partnerId: u.partner1 === personId ? u.partner2 : u.partner1,
    unionId: u.id,
    children: u.children,
  }));
}

/** Get children of a person */
export function getChildren(personId) {
  const personUnions = getUnionsForPerson(personId);
  const childIds = new Set();
  personUnions.forEach((u) => u.children.forEach((c) => childIds.add(c)));
  return [...childIds];
}

/** Get parents of a person */
export function getParents(personId) {
  const parentUnions = Object.values(unions).filter((u) =>
    u.children.includes(personId)
  );
  const parentIds = [];
  parentUnions.forEach((u) => {
    parentIds.push(u.partner1);
    parentIds.push(u.partner2);
  });
  return [...new Set(parentIds)];
}

/** Get siblings (full and half) */
export function getSiblings(personId) {
  const parentUnionsList = Object.values(unions).filter((u) =>
    u.children.includes(personId)
  );
  const siblings = { full: [], half: [] };

  const allParentIds = new Set();
  parentUnionsList.forEach((u) => {
    allParentIds.add(u.partner1);
    allParentIds.add(u.partner2);
  });

  const relatedUnions = Object.values(unions).filter(
    (u) => allParentIds.has(u.partner1) || allParentIds.has(u.partner2)
  );

  relatedUnions.forEach((u) => {
    u.children.forEach((childId) => {
      if (childId === personId) return;
      const childParentUnions = Object.values(unions).filter((cu) =>
        cu.children.includes(childId)
      );
      const childParentSet = new Set();
      childParentUnions.forEach((cu) => {
        childParentSet.add(cu.partner1);
        childParentSet.add(cu.partner2);
      });

      const myParents = new Set();
      parentUnionsList.forEach((pu) => {
        myParents.add(pu.partner1);
        myParents.add(pu.partner2);
      });

      const sharedParents = [...myParents].filter((p) =>
        childParentSet.has(p)
      );

      if (sharedParents.length >= 2) {
        if (!siblings.full.includes(childId)) siblings.full.push(childId);
      } else if (sharedParents.length === 1) {
        if (!siblings.half.includes(childId)) siblings.half.push(childId);
      }
    });
  });

  return siblings;
}

/** Get all people as an array */
export function getAllPeople() {
  return Object.values(people);
}

/** Get all unions as an array */
export function getAllUnions() {
  return Object.values(unions);
}

/** Compute branch membership for color-coding (teotista vs osorio side) */
export function computeBranches() {
  const branches = {};
  const visited = new Set();
  const queue = ["victor-rivadeneira"];

  branches["victor-rivadeneira"] = "root";
  branches["teotista-caceres"] = "teotista";
  branches["xxx-osorio"] = "osorio";

  while (queue.length > 0) {
    const id = queue.shift();
    if (visited.has(id)) continue;
    visited.add(id);

    const personUnions = getUnionsForPerson(id);
    personUnions.forEach((u) => {
      const partnerId = u.partner1 === id ? u.partner2 : u.partner1;

      let childBranch;
      if (u.id === "union-victor-teotista") {
        childBranch = "teotista";
      } else if (u.id === "union-victor-osorio") {
        childBranch = "osorio";
      } else {
        const b1 = branches[u.partner1];
        const b2 = branches[u.partner2];
        if (
          b1 && b2 &&
          b1 !== b2 &&
          b1 !== "root" && b2 !== "root" &&
          b1 !== "both" && b2 !== "both"
        ) {
          childBranch = "both";
        } else if (b1 === "both" || b2 === "both") {
          childBranch = "both";
        } else {
          childBranch =
            (b1 && b1 !== "root" ? b1 : null) ||
            (b2 && b2 !== "root" ? b2 : null) ||
            "unknown";
        }
      }

      if (!branches[partnerId]) branches[partnerId] = childBranch;
      u.children.forEach((childId) => {
        if (!branches[childId]) branches[childId] = childBranch;
      });

      if (!visited.has(partnerId)) queue.push(partnerId);
      u.children.forEach((childId) => {
        if (!visited.has(childId)) queue.push(childId);
      });
    });
  }

  return branches;
}

/** Count all descendants of a person */
export function getDescendantCount(personId, visited = new Set()) {
  if (visited.has(personId)) return 0;
  visited.add(personId);
  const children = getChildren(personId);
  let count = children.length;
  children.forEach((childId) => {
    count += getDescendantCount(childId, visited);
  });
  return count;
}
