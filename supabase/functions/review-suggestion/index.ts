// An approver accepts, rejects or asks for more info on a suggestion.
// Accepting commits the change to the tree's data files in GitHub, and the
// site's deploy workflow rebuilds the live tree.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders, json } from "../_shared/cors.ts";
import { readTree, commitFiles, PEOPLE_PATH, UNIONS_PATH } from "../_shared/github.ts";
import { applySuggestion } from "../_shared/applySuggestion.js";

const url = Deno.env.get("SUPABASE_URL")!;
const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const DECISIONS = new Set(["accepted", "rejected", "needs_info"]);

function bytesToBase64(bytes: Uint8Array) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(req) });
  if (req.method !== "POST") return json(req, { error: "Use POST" }, 405);

  try {
    // Who is asking? Must be signed in and on the approver list.
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer /, "");
    const { data: userData } = await admin.auth.getUser(token);
    const email = userData?.user?.email?.toLowerCase();
    if (!email) return json(req, { error: "Please sign in again" }, 401);
    const { data: approver } = await admin.from("approvers").select("email").ilike("email", email).maybeSingle();
    if (!approver) return json(req, { error: "Only approvers can review suggestions" }, 403);

    const { id, decision, reviewNote } = await req.json();
    if (!DECISIONS.has(decision)) return json(req, { error: "Unknown decision" }, 400);

    const { data: row } = await admin.from("suggestions").select("*").eq("id", id).maybeSingle();
    if (!row) return json(req, { error: "That suggestion is gone" }, 404);
    if (row.status === "accepted" || row.status === "rejected") {
      return json(req, { error: "Someone already reviewed this one" }, 409);
    }

    let commitSha: string | null = null;
    let summary = "";
    if (decision === "accepted" && row.type !== "note") {
      const s = {
        ...row.payload,
        type: row.type,
        personId: row.person_id,
        submitter: { name: row.submitter_name, relation: row.submitter_relation },
        source: row.source,
        note: row.note,
        hasPhoto: Boolean(row.photo_path),
      };
      const { tree, baseSha } = await readTree();
      const files: { path: string; text?: string; base64?: string }[] = [];
      let photoPath: string | undefined;
      if (row.type === "photo") {
        const { data: blob, error } = await admin.storage.from("suggestion-photos").download(row.photo_path);
        if (error || !blob) throw error ?? new Error("Photo missing");
        const ext = row.photo_path.endsWith(".png") ? "png" : "jpg";
        const name = `${row.person_id}-${String(row.id).slice(0, 8)}.${ext}`;
        photoPath = `photos/${name}`;
        files.push({ path: `public/photos/${name}`, base64: bytesToBase64(new Uint8Array(await blob.arrayBuffer())) });
      }
      const result = applySuggestion(tree, s, { photoPath });
      summary = result.summary;
      files.push(
        { path: PEOPLE_PATH, text: JSON.stringify(result.tree.people, null, 2) + "\n" },
        { path: UNIONS_PATH, text: JSON.stringify(result.tree.unions, null, 2) + "\n" },
      );
      const message =
        `${summary}\n\nFamily suggestion from ${row.submitter_name} (${row.submitter_relation}), ` +
        `accepted by ${email}.` + (row.source ? `\nSource: ${row.source}` : "");
      try {
        commitSha = await commitFiles(baseSha, files, message);
      } catch (e) {
        console.error(e);
        return json(req, { error: "Couldn't save to the tree just now. Please try again." }, 502);
      }
    }

    const { error } = await admin
      .from("suggestions")
      .update({
        status: decision,
        review_note: reviewNote || null,
        reviewed_by: email,
        reviewed_at: new Date().toISOString(),
        commit_sha: commitSha,
      })
      .eq("id", id);
    if (error) throw error;

    return json(req, { ok: true, summary, commitSha });
  } catch (e) {
    console.error(e);
    return json(req, { error: "Something went wrong. Please try again." }, 500);
  }
});
