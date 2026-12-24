import { useCallback, useEffect, useMemo, useState } from "react";
import { LanguageContext } from "./LanguageContext.js";
import {
  getDeviceLanguages,
  isLanguage,
  loadSavedLanguage,
  pickLanguage,
  saveLanguage,
  translate,
} from "./language.js";

/**
 * Opens the site in the visitor's language (see pickLanguage) and lets the
 * switch in the header change it. Only a choice made with the switch is
 * remembered; until then the site keeps following the phone.
 */
function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() =>
    pickLanguage(loadSavedLanguage(), getDeviceLanguages())
  );

  const setLang = useCallback((next) => {
    if (!isLanguage(next)) return;
    saveLanguage(next);
    setLangState(next);
  }, []);

  // Keep the page's own language, tab title and description in step.
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = translate(lang, "meta.title");
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", translate(lang, "meta.description"));
  }, [lang]);

  const value = useMemo(
    () => ({ lang, setLang, t: (key, vars) => translate(lang, key, vars) }),
    [lang, setLang]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export default LanguageProvider;
