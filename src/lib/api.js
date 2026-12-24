/** Sends a relative's note to Steven's email. */
import { IS_PREVIEW, WEB3FORMS_KEY, OWNER_NAME } from "./config.js";

export const LIMITS = { name: 100, contact: 150, message: 5000 };

/**
 * note: { personId?, personName?, message, name, contact }
 * Throws an Error with a readable message if it can't be sent.
 */
export async function sendNote(note) {
  const message = String(note.message || "").trim();
  const name = String(note.name || "").trim();
  const contact = String(note.contact || "").trim();
  if (!message) throw new Error("Please write your note first");
  if (!name) throw new Error("Please add your name");
  if (message.length > LIMITS.message) throw new Error("That note is too long");
  if (name.length > LIMITS.name || contact.length > LIMITS.contact) throw new Error("Please shorten your name or contact");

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
    throw new Error("Couldn't send. Please check your internet connection and try again.");
  }
  const result = await res.json().catch(() => ({}));
  if (!res.ok || result.success === false) {
    throw new Error(`Couldn't send just now. Please try again, or tell ${OWNER_NAME} directly.`);
  }
  return result;
}
