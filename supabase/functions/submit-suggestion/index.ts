// Receives a suggestion from a relative. No sign-in: the family code is the gate,
// and nothing reaches the tree until an approver accepts it.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders, json } from "../_shared/cors.ts";
import { readTree } from "../_shared/github.ts";
import { validateSuggestion, LIMITS } from "../_shared/applySuggestion.js";

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

function normalizeCode(code: unknown) {
  return String(code ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

async function sha256(text: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(req) });
  if (req.method !== "POST") return json(req, { error: "Use POST" }, 405);

  try {
    const { suggestion, familyCode, photo } = await req.json();

    const { data: settings } = await admin.from("settings").select("family_code_hash").eq("id", 1).single();
    if (!settings?.family_code_hash) {
      return json(req, { error: "Suggestions aren't open yet." }, 503);
    }
    if ((await sha256(normalizeCode(familyCode))) !== settings.family_code_hash) {
      return json(req, { error: "That family code doesn't match" }, 403);
    }

    const s = { ...suggestion, hasPhoto: Boolean(photo) };
    const { tree } = await readTree();
    try {
      validateSuggestion(tree, s);
    } catch (e) {
      return json(req, { error: (e as Error).message }, 400);
    }

    const id = crypto.randomUUID();
    let photoPath: string | null = null;
    if (s.type === "photo") {
      const match = /^data:(image\/(?:jpeg|png));base64,(.+)$/.exec(String(photo));
      if (!match) return json(req, { error: "Please send a JPEG or PNG photo" }, 400);
      const bytes = Uint8Array.from(atob(match[2]), (c) => c.charCodeAt(0));
      if (bytes.length > LIMITS.photoBytes) return json(req, { error: "That photo is too large" }, 400);
      photoPath = `${id}.${match[1] === "image/png" ? "png" : "jpg"}`;
      const { error } = await admin.storage
        .from("suggestion-photos")
        .upload(photoPath, bytes, { contentType: match[1] });
      if (error) throw error;
    }

    const { error } = await admin.from("suggestions").insert({
      id,
      type: s.type,
      person_id: s.personId,
      payload: { changes: s.changes, newPerson: s.newPerson, relation: s.relation },
      submitter_name: String(s.submitter.name).trim(),
      submitter_relation: String(s.submitter.relation).trim(),
      source: s.source || null,
      note: s.note || null,
      photo_path: photoPath,
    });
    if (error) throw error;

    return json(req, { ok: true });
  } catch (e) {
    console.error(e);
    return json(req, { error: "Something went wrong. Please try again." }, 500);
  }
});
