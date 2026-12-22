import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { people, unions, getFullName } from "../data/familyData";
import { describeSuggestion } from "../../supabase/functions/_shared/applySuggestion.js";
import {
  getReviewer,
  signIn,
  signOut,
  listSuggestions,
  reviewSuggestion,
  getFamilyCodeSet,
  setFamilyCode,
} from "../lib/api.js";
import { IS_PREVIEW } from "../lib/config.js";
import { resetPreview } from "../lib/previewStore.js";
import "./Suggestions.css";

const KIND_LABELS = {
  correction: "Fix",
  new_person: "New relative",
  photo: "Photo",
  note: "Note",
};

const STATUS_LABELS = {
  pending: "Waiting",
  needs_info: "Needs more info",
  accepted: "Accepted",
  rejected: "Rejected",
};

function formatDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

async function fetchReviewData() {
  const who = await getReviewer();
  if (!who?.isApprover) return { who, list: [], codeSet: true };
  const [list, codeSet] = await Promise.all([listSuggestions(), getFamilyCodeSet()]);
  return { who, list, codeSet };
}

function ReviewPage() {
  const [reviewer, setReviewer] = useState(undefined);
  const [suggestions, setSuggestions] = useState([]);
  const [filter, setFilter] = useState("open");
  const [error, setError] = useState("");
  const [codeSet, setCodeSet] = useState(true);

  const show = useCallback((data) => {
    setError("");
    setReviewer(data.who);
    setSuggestions(data.list);
    setCodeSet(data.codeSet);
  }, []);

  const load = useCallback(async () => {
    try {
      show(await fetchReviewData());
    } catch (e) {
      setError(e.message);
    }
  }, [show]);

  useEffect(() => {
    let cancelled = false;
    fetchReviewData()
      .then((data) => !cancelled && show(data))
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [show]);

  if (reviewer === undefined) {
    return <div className="review-page"><p className="muted">Loading…</p></div>;
  }

  if (!reviewer) {
    return (
      <div className="review-page">
        <div className="review-signin">
          <h1>Review family suggestions</h1>
          <p>Only approvers can see suggestions. Sign in with the Google account you were approved with.</p>
          <button className="btn btn-primary" onClick={() => signIn().catch((e) => setError(e.message))}>
            Sign in with Google
          </button>
          {error && <p className="form-error">{error}</p>}
        </div>
      </div>
    );
  }

  if (!reviewer.isApprover) {
    return (
      <div className="review-page">
        <div className="review-signin">
          <h1>Not an approver yet</h1>
          <p>{reviewer.email} isn&rsquo;t on the approver list. Ask Steven to add you.</p>
          <button className="btn" onClick={() => signOut().then(load)}>Sign out</button>
        </div>
      </div>
    );
  }

  const open = suggestions.filter((s) => s.status === "pending" || s.status === "needs_info");
  const shown = filter === "open" ? open : suggestions.filter((s) => !open.includes(s));

  return (
    <div className="review-page">
      <div className="review-head">
        <div>
          <h1>Family suggestions</h1>
          <p className="muted">
            {open.length === 0 ? "Nothing waiting." : `${open.length} waiting for review.`} Signed in as {reviewer.email}.
          </p>
        </div>
        <div className="review-tabs">
          <button className={`kind-chip ${filter === "open" ? "active" : ""}`} onClick={() => setFilter("open")}>
            Waiting ({open.length})
          </button>
          <button className={`kind-chip ${filter === "done" ? "active" : ""}`} onClick={() => setFilter("done")}>
            Done ({suggestions.length - open.length})
          </button>
        </div>
      </div>

      {error && <p className="form-error">{error}</p>}

      {!codeSet && (
        <p className="form-error">
          No family code is set yet, so nobody can send suggestions. Set one below.
        </p>
      )}

      {shown.length === 0 && (
        <p className="review-empty">
          {filter === "open"
            ? "No suggestions waiting. Open any profile and press \u201cSuggest a change\u201d to try one."
            : "Nothing reviewed yet."}
        </p>
      )}

      <div className="review-list">
        {shown.map((s) => (
          <SuggestionCard key={s.id} suggestion={s} onDone={load} />
        ))}
      </div>

      <FamilyCodeBox onSaved={() => setCodeSet(true)} />

      {IS_PREVIEW ? (
        <button
          className="btn btn-quiet"
          onClick={() => {
            resetPreview();
            window.location.reload();
          }}
        >
          Clear the preview and start over
        </button>
      ) : (
        <button className="btn btn-quiet" onClick={() => signOut().then(load)}>Sign out</button>
      )}
    </div>
  );
}

function SuggestionCard({ suggestion: s, onDone }) {
  const [reviewNote, setReviewNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const tree = { people, unions };
  const rows = describeSuggestion(tree, s);
  const isOpen = s.status === "pending" || s.status === "needs_info";

  async function decide(decision) {
    setBusy(true);
    setError("");
    try {
      const res = await reviewSuggestion(s, decision, reviewNote.trim());
      setResult({ decision, ...res });
      if (!IS_PREVIEW || decision !== "accepted") await onDone();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className={`review-card status-${s.status}`}>
      <header className="review-card-head">
        <span className={`kind-tag kind-${s.type}`}>{KIND_LABELS[s.type] || s.type}</span>
        <Link to={`/person/${s.personId}`} className="review-person">
          {getFullName(s.personId)}
        </Link>
        <span className="status-tag">{STATUS_LABELS[s.status] || s.status}</span>
      </header>
      <p className="review-from">
        From <strong>{s.submitter?.name}</strong> ({s.submitter?.relation}) · {formatDate(s.createdAt)}
      </p>

      {rows.length > 0 && (
        <table className="diff-table">
          <thead>
            <tr>
              <th></th>
              <th>Now</th>
              <th>Suggested</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label}>
                <th scope="row">{r.label}</th>
                <td className="diff-old">{r.current}</td>
                <td className="diff-new">{r.proposed}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {s.photoUrl && <img className="photo-preview" src={s.photoUrl} alt={`Suggested photo of ${getFullName(s.personId)}`} />}
      {s.note && <p className="review-note"><span>Note:</span> {s.note}</p>}
      {s.source && <p className="review-note"><span>Source:</span> {s.source}</p>}
      {s.type === "note" && (
        <p className="hint">Accepting a note marks it done; the tree itself is edited by hand.</p>
      )}
      {s.reviewNote && <p className="review-note"><span>Review note:</span> {s.reviewNote}</p>}

      {isOpen && !result && (
        <div className="review-actions">
          <input
            placeholder="Note back to them (optional)"
            value={reviewNote}
            onChange={(e) => setReviewNote(e.target.value)}
          />
          <div className="suggest-actions">
            <button className="btn btn-primary" disabled={busy} onClick={() => decide("accepted")}>
              Accept
            </button>
            <button className="btn" disabled={busy} onClick={() => decide("needs_info")}>
              Needs more info
            </button>
            <button className="btn btn-danger" disabled={busy} onClick={() => decide("rejected")}>
              Reject
            </button>
          </div>
        </div>
      )}
      {error && <p className="form-error">{error}</p>}
      {result && result.decision === "accepted" && (
        <div className="review-result">
          {IS_PREVIEW ? (
            <>
              <p>Accepted. In the real site this is saved to the tree and the site rebuilds in a couple of minutes.</p>
              <button
                className="btn btn-primary"
                onClick={() => {
                  window.location.hash = `#/person/${s.personId}`;
                  window.location.reload();
                }}
              >
                See it on the tree
              </button>
            </>
          ) : (
            <p>Accepted and saved. The site updates in a couple of minutes.</p>
          )}
        </div>
      )}
    </article>
  );
}

function FamilyCodeBox({ onSaved }) {
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function save(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    try {
      await setFamilyCode(code);
      setMessage("Saved. Share the new code with family; the old one stops working now.");
      setCode("");
      onSaved();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <form className="code-box" onSubmit={save}>
      <h2>Family code</h2>
      <p className="muted">
        Relatives type this when they send a suggestion. Pick something family would recognize, and
        change it anytime.
        {IS_PREVIEW && " In this preview it starts as \u201cpreview\u201d."}
      </p>
      <div className="code-row">
        <input
          id="new-family-code"
          autoComplete="off"
          placeholder="New family code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
        <button className="btn" type="submit">Save code</button>
      </div>
      {message && <p className="form-ok">{message}</p>}
      {error && <p className="form-error">{error}</p>}
    </form>
  );
}

export default ReviewPage;
