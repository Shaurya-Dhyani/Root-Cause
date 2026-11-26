import en from "./en.json";
import hi from "./hi.json";
import kn from "./kn.json";

export type LangCode = "kn" | "hi" | "en";

type RawEntry = string | { text: string; _comment?: string };
type Dictionary = Record<string, RawEntry>;

const DICTIONARIES: Record<LangCode, Dictionary> = {
  kn: kn as Dictionary,
  hi: hi as Dictionary,
  en: en as Dictionary,
};

export function t(
  lang: LangCode,
  key: string,
  vars?: Record<string, string | number>
): string {
  const dict = DICTIONARIES[lang] || DICTIONARIES.en;
  const raw = dict[key] ?? (DICTIONARIES.en as Dictionary)[key] ?? key;
  let template = typeof raw === "string" ? raw : raw.text;

  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      template = template.replaceAll(`{${k}}`, String(v));
    }
  }
  return template;
}

export function localizedName(
  names: Record<string, string> | undefined,
  lang: LangCode,
  fallback = ""
): string {
  if (!names) return fallback;
  return names[lang] || names.en || Object.values(names)[0] || fallback;
}
