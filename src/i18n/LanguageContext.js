import { createContext, useContext } from "react";
import { DEFAULT_LANGUAGE, translate } from "./language.js";

export const LanguageContext = createContext({
  lang: DEFAULT_LANGUAGE,
  setLang: () => {},
  t: (key, vars) => translate(DEFAULT_LANGUAGE, key, vars),
});

/**
 * const { lang, setLang, t } = useLanguage();
 * lang is "en" or "es"; t("some.key", { owner: "Steven" }) gives the text.
 */
export function useLanguage() {
  return useContext(LanguageContext);
}
