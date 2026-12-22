import { useEffect, useRef, useState } from "react";
import { getFullName } from "../data/familyData";
import { sendNote } from "../lib/api.js";
import { IS_PREVIEW, OWNER_NAME } from "../lib/config.js";
import "./Suggestions.css";

// Remember the sender between visits so relatives don't retype it.
function loadSender() {
  try {
    return JSON.parse(localStorage.getItem("family-tree-sender")) || { name: "", contact: "" };
  } catch {
    return { name: "", contact: "" };
  }
}

function saveSender(sender) {
  try {
    localStorage.setItem("family-tree-sender", JSON.stringify(sender));
  } catch {
    // Not remembered: fine.
  }
}

/**
 * A simple pop-up form: one big box for the note, the sender's name, and an
 * optional way to reach them. Sending emails it to Steven.
 * personId is optional; without it the note is about the tree in general.
 */
function SuggestDialog({ personId = null, onClose }) {
  const personName = personId ? getFullName(personId) : null;
  const [message, setMessage] = useState("");
  const [sender, setSender] = useState(loadSender);
  const [about, setAbout] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const firstField = useRef(null);

  useEffect(() => {
    firstField.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSending(true);
    try {
      await sendNote({
        personId,
        personName: personName || about.trim() || null,
        message,
        name: sender.name,
        contact: sender.contact,
      });
      saveSender(sender);
      setSent(true);
    } catch (e) {
      setError(e.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="dialog-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="suggest-title">
        {sent ? (
          <div className="dialog-sent">
            <h2 id="suggest-title">Thank you!</h2>
            <p>
              {IS_PREVIEW
                ? `This is only a preview, so nothing was sent. On the real site, ${OWNER_NAME} gets your note by email.`
                : `${OWNER_NAME} got your note and will update the tree.`}
            </p>
            <button className="btn btn-primary btn-big" onClick={onClose}>
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <h2 id="suggest-title">
              {personName ? `Send ${OWNER_NAME} a correction about ${personName}` : `Send ${OWNER_NAME} a note`}
            </h2>
            <p className="dialog-lead">
              Something wrong or missing? Write it in your own words.
            </p>

            {!personName && (
              <label>
                Who is it about?
                <input
                  id="note-about"
                  value={about}
                  onChange={(e) => setAbout(e.target.value)}
                  placeholder="For example: Tía Andrea"
                />
              </label>
            )}

            <label>
              Your note
              <textarea
                id="note-message"
                ref={firstField}
                rows={6}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="For example: She was born in 1952 in Lima, and she also had a son named Luis."
                required
              />
            </label>

            <label>
              Your name
              <input
                id="note-name"
                autoComplete="name"
                value={sender.name}
                onChange={(e) => setSender({ ...sender, name: e.target.value })}
                required
              />
            </label>

            <label>
              Your email or phone (optional, so {OWNER_NAME} can reply)
              <input
                id="note-contact"
                autoComplete="email"
                value={sender.contact}
                onChange={(e) => setSender({ ...sender, contact: e.target.value })}
              />
            </label>

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <div className="dialog-actions">
              <button className="btn btn-primary btn-big" type="submit" disabled={sending}>
                {sending ? "Sending…" : "Send"}
              </button>
              <button className="btn btn-big" type="button" onClick={onClose}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default SuggestDialog;
