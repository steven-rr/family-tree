import { useEffect, useRef, useState } from "react";
import { getFullName } from "../data/familyData";
import { sendNote } from "../lib/api.js";
import { IS_PREVIEW, OWNER_NAME } from "../lib/config.js";
import { useLanguage } from "../i18n/LanguageContext.js";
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
  const { lang, t } = useLanguage();
  // What the visitor sees, in their language...
  const personName = personId ? getFullName(personId, lang) : null;
  // ...and what goes in the email to Steven, as stored in the tree.
  const personNameForEmail = personId ? getFullName(personId) : null;
  const [message, setMessage] = useState("");
  const [sender, setSender] = useState(loadSender);
  const [about, setAbout] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(""); // an error code, see NoteError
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
        personName: personNameForEmail || about.trim() || null,
        message,
        name: sender.name,
        contact: sender.contact,
      });
      saveSender(sender);
      setSent(true);
    } catch (e) {
      setError(e.code || "send_failed");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="dialog-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="suggest-title">
        {sent ? (
          <div className="dialog-sent">
            <h2 id="suggest-title">{t("suggest.thanks")}</h2>
            <p>
              {t(IS_PREVIEW ? "suggest.sentPreview" : "suggest.sent", { owner: OWNER_NAME })}
            </p>
            <button className="btn btn-primary btn-big" onClick={onClose}>
              {t("suggest.close")}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <h2 id="suggest-title">
              {personName
                ? t("suggest.titlePerson", { owner: OWNER_NAME, person: personName })
                : t("suggest.titleGeneral", { owner: OWNER_NAME })}
            </h2>
            <p className="dialog-lead">
              {t("suggest.lead")}
            </p>

            {!personName && (
              <label>
                {t("suggest.about")}
                <input
                  id="note-about"
                  value={about}
                  onChange={(e) => setAbout(e.target.value)}
                  placeholder={t("suggest.aboutExample")}
                />
              </label>
            )}

            <label>
              {t("suggest.note")}
              <textarea
                id="note-message"
                ref={firstField}
                rows={6}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={t("suggest.noteExample")}
                required
              />
            </label>

            <label>
              {t("suggest.name")}
              <input
                id="note-name"
                autoComplete="name"
                value={sender.name}
                onChange={(e) => setSender({ ...sender, name: e.target.value })}
                required
              />
            </label>

            <label>
              {t("suggest.contact", { owner: OWNER_NAME })}
              <input
                id="note-contact"
                autoComplete="email"
                value={sender.contact}
                onChange={(e) => setSender({ ...sender, contact: e.target.value })}
              />
            </label>

            {error && (
              <p className="form-error" role="alert">
                {t(`error.${error}`, { owner: OWNER_NAME })}
              </p>
            )}

            <div className="dialog-actions">
              <button className="btn btn-primary btn-big" type="submit" disabled={sending}>
                {sending ? t("suggest.sending") : t("suggest.send")}
              </button>
              <button className="btn btn-big" type="button" onClick={onClose}>
                {t("suggest.cancel")}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default SuggestDialog;
