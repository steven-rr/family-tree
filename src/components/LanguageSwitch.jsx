import { useLanguage } from "../i18n/LanguageContext.js";
import { LANGUAGE_NAMES, SWITCH_LABELS } from "../i18n/language.js";

/**
 * The English / Español button in the header. It always names the other
 * language, in that language, so someone who can't read the page can still
 * find their own.
 */
function LanguageSwitch() {
  const { lang, setLang } = useLanguage();
  const other = lang === "es" ? "en" : "es";

  return (
    <button
      type="button"
      className="lang-switch"
      lang={other}
      title={SWITCH_LABELS[other]}
      aria-label={SWITCH_LABELS[other]}
      onClick={() => setLang(other)}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <path d="M2 12h20" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
      {LANGUAGE_NAMES[other]}
    </button>
  );
}

export default LanguageSwitch;
