import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  getPerson,
  getFullName,
  getDisplayName,
  getParents,
  getChildren,
  getPartners,
  getSiblings,
  getBio,
} from "../data/familyData";
import { SUGGESTIONS_ON, OWNER_NAME } from "../lib/config.js";
import { useLanguage } from "../i18n/LanguageContext.js";
import { marriageLabel } from "../i18n/language.js";
import SuggestDialog from "./SuggestDialog.jsx";
import "./PersonProfile.css";
import "./Suggestions.css";

function PersonProfile() {
  const { personId } = useParams();
  const navigate = useNavigate();
  const { lang, t } = useLanguage();
  const person = getPerson(personId);
  const [suggesting, setSuggesting] = useState(false);

  if (!person) {
    return (
      <div className="profile-not-found">
        <h2>{t("profile.notFoundTitle")}</h2>
        <p>{t("profile.notFoundBody", { id: personId })}</p>
        <button className="profile-back-btn" onClick={() => navigate("/")}>
          {t("profile.backToTree")}
        </button>
      </div>
    );
  }

  const parents = getParents(personId);
  const partners = getPartners(personId);
  const children = getChildren(personId);
  const siblings = getSiblings(personId);
  const isMale = person.gender === "male";
  const bio = getBio(personId, lang);

  return (
    <div className="profile-page">
      {suggesting && <SuggestDialog personId={personId} onClose={() => setSuggesting(false)} />}
      {/* Hero Section */}
      <div className={`profile-hero ${isMale ? "male" : "female"}`}>
        <div className="profile-hero-bg"></div>
        <div className="profile-hero-content">
          <div className={`profile-avatar ${isMale ? "male" : "female"}`}>
            {person.photo ? (
              <img src={person.photo} alt={getFullName(personId, lang)} />
            ) : (
              <span className="avatar-icon">{isMale ? "👤" : "👩"}</span>
            )}
          </div>
          <h1 className="profile-name">{getDisplayName(personId, lang)}</h1>
          <div className="profile-meta">
            {person.birthYear && (
              <span className="meta-item">
                {t("profile.born", { year: person.birthYear })}
              </span>
            )}
            {person.deathYear && (
              <span className="meta-item">
                {t("profile.died", { year: person.deathYear })}
              </span>
            )}
            {!person.birthYear && !person.deathYear && (
              <span className="meta-item meta-muted">{t("profile.datesUnknown")}</span>
            )}
          </div>
          {SUGGESTIONS_ON && (
            <div className="profile-suggest">
              <button className="btn btn-primary btn-big" onClick={() => setSuggesting(true)}>
                {t("tree.sendCorrection", { owner: OWNER_NAME })}
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="profile-body">
        {/* Bio Section */}
        {bio && (
          <section className="profile-section">
            <h2 className="section-title">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
              </svg>
              {t("profile.about")}
            </h2>
            <p className="profile-bio">{bio}</p>
          </section>
        )}

        {/* Parents */}
        {parents.length > 0 && (
          <section className="profile-section">
            <h2 className="section-title">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              {t("profile.parents")}
            </h2>
            <div className="person-cards">
              {parents.map((pid) => (
                <PersonCard key={pid} personId={pid} onClick={() => navigate(`/person/${pid}`)} />
              ))}
            </div>
          </section>
        )}

        {/* Partners / Marriages */}
        {partners.length > 0 && (
          <section className="profile-section">
            <h2 className="section-title">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
              {partners.length > 1
                ? t("profile.marriages")
                : getPerson(partners[0].partnerId)?.gender === "female"
                  ? t("profile.spouseFemale")
                  : t("profile.spouseMale")}
            </h2>
            {partners.map((p, idx) => (
              <div key={p.unionId} className="marriage-block">
                {partners.length > 1 && (
                  <div className="marriage-label">
                    {marriageLabel(lang, idx)}
                  </div>
                )}
                <div className="person-cards">
                  <PersonCard
                    personId={p.partnerId}
                    onClick={() => navigate(`/person/${p.partnerId}`)}
                  />
                </div>
                {p.children.length > 0 && (
                  <div className="marriage-children">
                    <span className="children-label">{t("profile.childrenFromMarriage")}</span>
                    <div className="person-cards person-cards-sm">
                      {p.children.map((cid) => (
                        <PersonCard
                          key={cid}
                          personId={cid}
                          small
                          onClick={() => navigate(`/person/${cid}`)}
                        />
                      ))}
                    </div>
                  </div>
                )}
                {p.children.length === 0 && (
                  <div className="marriage-children">
                    <span className="children-label children-none">{t("profile.noChildrenFromMarriage")}</span>
                  </div>
                )}
              </div>
            ))}
          </section>
        )}

        {/* Siblings */}
        {(siblings.full.length > 0 || siblings.half.length > 0) && (
          <section className="profile-section">
            <h2 className="section-title">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              {t("profile.siblings")}
            </h2>
            {siblings.full.length > 0 && (
              <div className="sibling-group">
                <span className="sibling-label">{t("profile.fullSiblings")}</span>
                <div className="person-cards person-cards-sm">
                  {siblings.full.map((sid) => (
                    <PersonCard
                      key={sid}
                      personId={sid}
                      small
                      onClick={() => navigate(`/person/${sid}`)}
                    />
                  ))}
                </div>
              </div>
            )}
            {siblings.half.length > 0 && (
              <div className="sibling-group">
                <span className="sibling-label">{t("profile.halfSiblings")}</span>
                <div className="person-cards person-cards-sm">
                  {siblings.half.map((sid) => (
                    <PersonCard
                      key={sid}
                      personId={sid}
                      small
                      onClick={() => navigate(`/person/${sid}`)}
                    />
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* All Children (if not already shown through marriages) */}
        {children.length > 0 && partners.length === 0 && (
          <section className="profile-section">
            <h2 className="section-title">{t("profile.children")}</h2>
            <div className="person-cards">
              {children.map((cid) => (
                <PersonCard key={cid} personId={cid} onClick={() => navigate(`/person/${cid}`)} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

/** Reusable card for displaying a family member link */
function PersonCard({ personId, onClick, small = false }) {
  const { lang } = useLanguage();
  const person = getPerson(personId);
  if (!person) return null;

  const isMale = person.gender === "male";
  return (
    <button
      className={`person-card ${isMale ? "male" : "female"} ${small ? "small" : ""}`}
      onClick={onClick}
    >
      <span className="person-card-avatar">
        {person.photo ? <img src={person.photo} alt="" /> : isMale ? "👤" : "👩"}
      </span>
      <span className="person-card-name">{getFullName(personId, lang)}</span>
      <span className="person-card-arrow">→</span>
    </button>
  );
}

export default PersonProfile;
