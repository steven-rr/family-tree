/** Sends a relative's note to Steven's email. */
import { IS_PREVIEW, WEB3FORMS_KEY } from "./config.js";

export const LIMITS = { name: 100, contact: 150, message: 5000 };

/**
 * Why a note couldn't be sent. `code` picks the message the form shows, in the
 * visitor's language ("error.<code>" in src/i18n/strings.js).
 */
export class NoteError extends Error {
  constructor(code) {
    super(code);
    this.name = "NoteError";
    this.code = code;
  }
}

/**
 * note: { personId?, personName?, message, name, contact }
 * Throws a NoteError if it can't be sent.
 *
 * The email itself is always in English, because Steven is the one who reads
 * it. The note inside is whatever the relative wrote, in their own language.
 */
export async function sendNote(note) {
  const message = String(note.message || "").trim();
  const name = String(note.name || "").trim();
  const contact = String(note.contact || "").trim();
  if (!message) throw new NoteError("message_required");
  if (!name) throw new NoteError("name_required");
  if (message.length > LIMITS.message) throw new NoteError("message_too_long");
  if (name.length > LIMITS.name || contact.length > LIMITS.contact) throw new NoteError("fields_too_long");

  if (IS_PREVIEW) {
    // Nothing leaves the browser in the preview.
    await new Promise((resolve) => setTimeout(resolve, 600));
    return { preview: true };
  }

  const about = note.personName || "the family tree";
  const body = {
    access_key: WEB3FORMS_KEY,
    subject: `Family tree: note about ${about}`,
    from_name: "Rivadeneira Family Tree",
    About: about,
    Message: message,
    From: name,
    "How to reach them": contact || "Not given",
  };
  if (note.personId) {
    body["Profile link"] = `${window.location.origin}${window.location.pathname}#/person/${note.personId}`;
  }
  if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact)) body.replyto = contact;

  let res;
  try {
    res = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new NoteError("network");
  }
  const result = await res.json().catch(() => ({}));
  if (!res.ok || result.success === false) {
    throw new NoteError("send_failed");
  }
  return result;
}
