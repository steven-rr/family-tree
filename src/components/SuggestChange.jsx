import { useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  getPerson,
  getFullName,
  getDisplayName,
  getPartners,
} from "../data/familyData";
import { EDITABLE_FIELDS, FIELD_LABELS } from "../../supabase/functions/_shared/applySuggestion.js";
import { submitSuggestion } from "../lib/api.js";
import { resizePhoto } from "../lib/photo.js";
import { IS_PREVIEW, PREVIEW_CODE } from "../lib/config.js";
import "./Suggestions.css";

const KINDS = [
  { id: "correction", label: "Fix something" },
  { id: "new_person", label: "Add a relative" },
  { id: "photo", label: "Add a photo" },
  { id: "note", label: "Something else" },
];

const blankPerson = {
  firstName: "",
  middleName: "",
  lastName: "",
  nickname: "",
  gender: "female",
  birthYear: "",
  deathYear: "",
  bio: "",
};

// Remember who's suggesting between visits, so relatives don't retype it.
function loadSubmitter() {
  try {
    return JSON.parse(localStorage.getItem("family-tree-submitter")) || { name: "", relation: "" };
  } catch {
    return { name: "", relation: "" };
  }
}

function saveSubmitter(submitter) {
  try {
    localStorage.setItem("family-tree-submitter", JSON.stringify(submitter));
  } catch {
    // Not remembered: fine.
  }
}

function SuggestChange() {
  const { personId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const person = getPerson(personId);

  const startKind = KINDS.some((k) => k.id === params.get("type")) ? params.get("type") : "correction";
  const [kind, setKind] = useState(startKind);
  const [submitter, setSubmitter] = useState(loadSubmitter);
  const [familyCode, setFamilyCode] = useState("");
  const [fields, setFields] = useState(() =>
    Object.fromEntries(EDITABLE_FIELDS.map((f) => [f, person?.[f] ?? ""]))
  );
  const [newPerson, setNewPerson] = useState(blankPerson);
  const [relationKind, setRelationKind] = useState("child");
  const [unionId, setUnionId] = useState("");
  const [photo, setPhoto] = useState(null);
  const [source, setSource] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  if (!person) {
    return (
      <div className="suggest-page">
        <p>No record found for &ldquo;{personId}&rdquo;.</p>
      </div>
    );
  }

  const name = getFullName(personId);
  const partners = getPartners(personId);

  async function choosePhoto(event) {
    const file = event.target.files?.[0];
    setError("");
    if (!file) return setPhoto(null);
    try {
      setPhoto(await resizePhoto(file));
    } catch (e) {
      setError(e.message);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    const suggestion = {
      type: kind,
      personId,
      submitter: { name: submitter.name.trim(), relation: submitter.relation.trim() },
      source: source.trim(),
      note: note.trim(),
    };
    if (kind === "correction") {
      const changes = {};
      for (const f of EDITABLE_FIELDS) {
        const before = person[f] ?? "";
        if (String(fields[f]).trim() !== String(before).trim()) changes[f] = fields[f];
      }
      suggestion.changes = changes;
    } else if (kind === "new_person") {
      suggestion.newPerson = newPerson;
      suggestion.relation = { kind: relationKind };
      if (relationKind === "child" && unionId) suggestion.relation.unionId = unionId;
    }

    setSending(true);
    try {
      await submitSuggestion(suggestion, familyCode, kind === "photo" ? photo : null);
      saveSubmitter(suggestion.submitter);
      setSent(true);
      window.scrollTo(0, 0);
    } catch (e) {
      setError(e.message);
    } finally {
      setSending(false);
    }
  }

  if (sent) {
    return (
      <div className="suggest-page">
        <div className="suggest-done">
          <h1>Thank you!</h1>
          <p>
            Your suggestion about {name} is waiting for review. It will show on the tree once
            it&rsquo;s approved.
          </p>
          <div className="suggest-actions">
            <button className="btn btn-primary" onClick={() => navigate(`/person/${personId}`)}>
              Back to {getDisplayName(personId)}
            </button>
            <button
              className="btn"
              onClick={() => {
                setSent(false);
                setNote("");
                setSource("");
                setPhoto(null);
              }}
            >
              Suggest something else
            </button>
          </div>
        </div>
      </div>
    );
  }

  const updateField = (f) => (e) => setFields({ ...fields, [f]: e.target.value });
  const updateNew = (f) => (e) => setNewPerson({ ...newPerson, [f]: e.target.value });

  return (
    <div className="suggest-page">
      <form className="suggest-form" onSubmit={handleSubmit}>
        <h1>Suggest a change for {name}</h1>
        <p className="suggest-lead">
          Nothing changes on the tree until it&rsquo;s reviewed and approved.
        </p>

        <div className="kind-picker" role="tablist">
          {KINDS.map((k) => (
            <button
              type="button"
              key={k.id}
              role="tab"
              aria-selected={kind === k.id}
              className={`kind-chip ${kind === k.id ? "active" : ""}`}
              onClick={() => setKind(k.id)}
            >
              {k.label}
            </button>
          ))}
        </div>

        {kind === "correction" && (
          <fieldset>
            <legend>Change what&rsquo;s wrong or missing</legend>
            <div className="field-grid">
              {EDITABLE_FIELDS.filter((f) => f !== "bio" && f !== "gender").map((f) => (
                <label key={f}>
                  {FIELD_LABELS[f]}
                  <input
                    id={`fix-${f}`}
                    value={fields[f]}
                    onChange={updateField(f)}
                    inputMode={f.endsWith("Year") ? "numeric" : undefined}
                  />
                </label>
              ))}
              <label>
                {FIELD_LABELS.gender}
                <select id="fix-gender" value={fields.gender} onChange={updateField("gender")}>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                </select>
              </label>
            </div>
            <label className="wide">
              {FIELD_LABELS.bio}
              <textarea id="fix-bio" rows={5} value={fields.bio} onChange={updateField("bio")} />
            </label>
          </fieldset>
        )}

        {kind === "new_person" && (
          <fieldset>
            <legend>Who should be added?</legend>
            <div className="relation-row">
              <label className="radio">
                <input
                  type="radio"
                  name="relation"
                  checked={relationKind === "child"}
                  onChange={() => setRelationKind("child")}
                />
                A child of {getDisplayName(personId)}
              </label>
              <label className="radio">
                <input
                  type="radio"
                  name="relation"
                  checked={relationKind === "spouse"}
                  onChange={() => setRelationKind("spouse")}
                />
                A spouse or partner of {getDisplayName(personId)}
              </label>
            </div>
            {relationKind === "child" && partners.length > 1 && (
              <label className="wide">
                Other parent
                <select id="new-union" value={unionId} onChange={(e) => setUnionId(e.target.value)} required>
                  <option value="">Choose…</option>
                  {partners.map((p) => (
                    <option key={p.unionId} value={p.unionId}>
                      {getFullName(p.partnerId)}
                    </option>
                  ))}
                  <option value="new">Someone not in the tree</option>
                </select>
              </label>
            )}
            <div className="field-grid">
              <label>
                First name
                <input id="new-firstName" value={newPerson.firstName} onChange={updateNew("firstName")} required />
              </label>
              <label>
                Middle name
                <input id="new-middleName" value={newPerson.middleName} onChange={updateNew("middleName")} />
              </label>
              <label>
                Last name
                <input id="new-lastName" value={newPerson.lastName} onChange={updateNew("lastName")} />
              </label>
              <label>
                Nickname
                <input id="new-nickname" value={newPerson.nickname} onChange={updateNew("nickname")} />
              </label>
              <label>
                Gender
                <select id="new-gender" value={newPerson.gender} onChange={updateNew("gender")}>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                </select>
              </label>
              <label>
                Birth year
                <input id="new-birthYear" inputMode="numeric" value={newPerson.birthYear} onChange={updateNew("birthYear")} />
              </label>
              <label>
                Death year
                <input id="new-deathYear" inputMode="numeric" value={newPerson.deathYear} onChange={updateNew("deathYear")} />
              </label>
            </div>
            <label className="wide">
              About them
              <textarea id="new-bio" rows={4} value={newPerson.bio} onChange={updateNew("bio")} />
            </label>
            <p className="hint">If they&rsquo;re living, please check they&rsquo;re happy to be added.</p>
          </fieldset>
        )}

        {kind === "photo" && (
          <fieldset>
            <legend>Choose a photo of {getDisplayName(personId)}</legend>
            <input id="photo-file" type="file" accept="image/*" onChange={choosePhoto} />
            {photo && <img className="photo-preview" src={photo} alt="Chosen photo" />}
            <p className="hint">Photos of living relatives only with their OK.</p>
          </fieldset>
        )}

        {kind === "note" && (
          <fieldset>
            <legend>What should change?</legend>
            <p className="hint">For example a wrong parent, a missing marriage, or a story about them.</p>
          </fieldset>
        )}

        <label className="wide">
          {kind === "note" ? "Your suggestion" : "Anything else to add (optional)"}
          <textarea id="note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} required={kind === "note"} />
        </label>
        <label className="wide">
          How do you know this? (optional)
          <input
            id="source"
            placeholder="For example: Tía Andrea told me, or a birth certificate"
            value={source}
            onChange={(e) => setSource(e.target.value)}
          />
        </label>

        <fieldset className="about-you">
          <legend>About you</legend>
          <div className="field-grid">
            <label>
              Your name
              <input
                id="submitter-name"
                autoComplete="name"
                value={submitter.name}
                onChange={(e) => setSubmitter({ ...submitter, name: e.target.value })}
                required
              />
            </label>
            <label>
              How you&rsquo;re related
              <input
                id="submitter-relation"
                placeholder="For example: granddaughter of Ovidio"
                value={submitter.relation}
                onChange={(e) => setSubmitter({ ...submitter, relation: e.target.value })}
                required
              />
            </label>
            <label>
              Family code
              <input
                id="family-code"
                autoComplete="off"
                value={familyCode}
                onChange={(e) => setFamilyCode(e.target.value)}
                required
              />
            </label>
          </div>
          {IS_PREVIEW && (
            <p className="hint">In this preview the family code is &ldquo;{PREVIEW_CODE}&rdquo;.</p>
          )}
        </fieldset>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <div className="suggest-actions">
          <button className="btn btn-primary" type="submit" disabled={sending}>
            {sending ? "Sending…" : "Send suggestion"}
          </button>
          <button className="btn" type="button" onClick={() => navigate(`/person/${personId}`)}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

export default SuggestChange;
