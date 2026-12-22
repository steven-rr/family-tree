/**
 * Everything the site does with suggestions goes through here, so the
 * forms and the review page don't care whether they're running on the
 * live site or in the preview.
 */
import peopleData from "../data/people.json";
import unionsData from "../data/unions.json";
import { people, unions } from "../data/familyData.js";
import { IS_PREVIEW, PREVIEW_CODE, SUPABASE_URL, SUPABASE_KEY } from "./config.js";
import { getPreviewState, updatePreviewState } from "./previewStore.js";
import { applySuggestion, validateSuggestion } from "../../supabase/functions/_shared/applySuggestion.js";

/** Normalize a family code the same way the server does. */
export function normalizeCode(code) {
  return String(code || "").trim().toLowerCase().replace(/\s+/g, " ");
}

export async function hashCode(code) {
  const bytes = new TextEncoder().encode(normalizeCode(code));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function currentTree() {
  return { people, unions };
}

// ---------------------------------------------------------------- Supabase

let clientPromise = null;
function supabase() {
  if (!clientPromise) {
    clientPromise = import("@supabase/supabase-js").then(({ createClient }) =>
      createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { flowType: "pkce", detectSessionInUrl: true } })
    );
  }
  return clientPromise;
}

async function callFunction(name, body, withSession = false) {
  const headers = { "Content-Type": "application/json", apikey: SUPABASE_KEY };
  if (withSession) {
    const client = await supabase();
    const { data } = await client.auth.getSession();
    if (!data.session) throw new Error("Please sign in again");
    headers.Authorization = `Bearer ${data.session.access_token}`;
  }
  const res = await fetch(`${SUPABASE_URL}/functions/v1/${name}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  const result = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(result.error || "Something went wrong. Please try again.");
  return result;
}

// ---------------------------------------------------------------- Submitting

/**
 * Send a suggestion. `photoDataUrl` is a resized JPEG as a data: URL, or null.
 * Throws an Error with a readable message if anything is wrong.
 */
export async function submitSuggestion(suggestion, familyCode, photoDataUrl = null) {
  const s = { ...suggestion, hasPhoto: Boolean(photoDataUrl) };
  validateSuggestion(currentTree(), s);

  if (IS_PREVIEW) {
    const state = getPreviewState();
    const expected = state.familyCode ? normalizeCode(state.familyCode) : PREVIEW_CODE;
    if (normalizeCode(familyCode) !== expected) throw new Error("That family code doesn't match");
    const entry = {
      ...s,
      id: `preview-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      createdAt: new Date().toISOString(),
      status: "pending",
      photoUrl: photoDataUrl,
    };
    updatePreviewState({ suggestions: [entry, ...state.suggestions] });
    return entry;
  }

  return callFunction("submit-suggestion", { suggestion: s, familyCode, photo: photoDataUrl });
}

// ---------------------------------------------------------------- Reviewing

export async function getReviewer() {
  if (IS_PREVIEW) return { email: "you (preview)", isApprover: true };
  const client = await supabase();
  const { data } = await client.auth.getSession();
  if (!data.session) return null;
  const email = data.session.user.email;
  const { data: rows } = await client.from("approvers").select("email");
  const isApprover = (rows || []).some((r) => r.email.toLowerCase() === email.toLowerCase());
  return { email, isApprover };
}

export async function signIn() {
  const client = await supabase();
  sessionStorage.setItem("family-tree-after-sign-in", "/review");
  const redirectTo = window.location.origin + window.location.pathname;
  await client.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
}

export async function signOut() {
  const client = await supabase();
  await client.auth.signOut();
}

/** On load, finish a Google sign-in if one is in progress. Returns a route to open, or null. */
export async function finishSignIn() {
  if (IS_PREVIEW || !SUPABASE_URL || !SUPABASE_KEY) return null;
  const pending = sessionStorage.getItem("family-tree-after-sign-in");
  if (!pending) return null;
  const client = await supabase();
  const { data } = await client.auth.getSession();
  if (!data.session) return null;
  sessionStorage.removeItem("family-tree-after-sign-in");
  const url = new URL(window.location.href);
  if (url.searchParams.has("code")) {
    url.searchParams.delete("code");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  }
  return pending;
}

function fromRow(row) {
  return {
    ...row.payload,
    id: row.id,
    type: row.type,
    personId: row.person_id,
    createdAt: row.created_at,
    status: row.status,
    reviewNote: row.review_note,
    reviewedBy: row.reviewed_by,
    photoPath: row.photo_path,
    submitter: { name: row.submitter_name, relation: row.submitter_relation },
    source: row.source,
    note: row.note,
  };
}

export async function listSuggestions() {
  if (IS_PREVIEW) return getPreviewState().suggestions;
  const client = await supabase();
  const { data, error } = await client
    .from("suggestions")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  const list = data.map(fromRow);
  for (const s of list) {
    if (s.photoPath) {
      const { data: signed } = await client.storage
        .from("suggestion-photos")
        .createSignedUrl(s.photoPath, 3600);
      s.photoUrl = signed && signed.signedUrl;
    }
  }
  return list;
}

/** decision: "accepted" | "rejected" | "needs_info" */
export async function reviewSuggestion(suggestion, decision, reviewNote = "") {
  if (IS_PREVIEW) {
    const state = getPreviewState();
    let tree = state.tree || { people: peopleData, unions: unionsData };
    let summary = "";
    if (decision === "accepted") {
      const result = applySuggestion(tree, suggestion, { photoPath: suggestion.photoUrl });
      tree = result.tree;
      summary = result.summary;
    }
    const suggestions = state.suggestions.map((s) =>
      s.id === suggestion.id ? { ...s, status: decision, reviewNote, reviewedBy: "you (preview)" } : s
    );
    updatePreviewState({ suggestions, tree: decision === "accepted" ? tree : state.tree });
    return { summary };
  }
  return callFunction("review-suggestion", { id: suggestion.id, decision, reviewNote }, true);
}

export async function getFamilyCodeSet() {
  if (IS_PREVIEW) return true;
  const client = await supabase();
  const { data } = await client.from("settings").select("family_code_hash").eq("id", 1).single();
  return Boolean(data && data.family_code_hash);
}

export async function setFamilyCode(code) {
  if (normalizeCode(code).length < 4) throw new Error("Use at least 4 characters");
  if (IS_PREVIEW) {
    updatePreviewState({ familyCode: code });
    return;
  }
  const client = await supabase();
  const family_code_hash = await hashCode(code);
  const { error } = await client
    .from("settings")
    .update({ family_code_hash, updated_at: new Date().toISOString() })
    .eq("id", 1);
  if (error) throw new Error(error.message);
}
