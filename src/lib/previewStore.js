/**
 * Storage for the click-through preview. Suggestions and accepted changes
 * are kept in this browser only (localStorage), falling back to memory if
 * the browser blocks storage. Nobody else ever sees them.
 */
import { IS_PREVIEW } from "./config.js";

const KEY = "family-tree-preview-v1";
let memory = null;

function read() {
  if (memory) return memory;
  try {
    const raw = globalThis.localStorage && globalThis.localStorage.getItem(KEY);
    memory = raw ? JSON.parse(raw) : { suggestions: [], tree: null, familyCode: null };
  } catch {
    memory = { suggestions: [], tree: null, familyCode: null };
  }
  return memory;
}

function write(state) {
  memory = state;
  try {
    globalThis.localStorage && globalThis.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage is blocked or full: the preview still works until the page is reloaded.
  }
}

export function loadPreviewTree() {
  if (!IS_PREVIEW) return null;
  return read().tree;
}

export function getPreviewState() {
  return read();
}

export function updatePreviewState(change) {
  const next = { ...read(), ...change };
  write(next);
  return next;
}

export function resetPreview() {
  write({ suggestions: [], tree: null, familyCode: null });
}
