import en from "./en.json" with { type: "json" };
import hi from "./hi.json" with { type: "json" };
import kn from "./kn.json" with { type: "json" };

export type LangCode = "kn" | "hi" | "en";

type RawEntry = string | { text: string; _comment?: string };
type Dictionary = Record<string, RawEntry>;

export const DICTIONARIES: Record<LangCode, Dictionary> = {
  kn: kn as Dictionary,
  hi: hi as Dictionary,
  en: en as Dictionary,
};

export function formatIndianNumber(
  value: number,
  maximumFractionDigits = 2
): string {
  if (!Number.isFinite(value)) return "0";
  return value.toLocaleString("en-IN", { maximumFractionDigits });
}

export function formatINR(value: number): string {
  const rounded = Math.round(value);
  if (rounded < 0) {
    return `-₹${formatIndianNumber(Math.abs(rounded), 0)}`;
  }
  return `₹${formatIndianNumber(rounded, 0)}`;
}

export function t(
  lang: LangCode,
  key: string,
  vars?: Record<string, string | number>
): string {
  const dict = DICTIONARIES[lang] || DICTIONARIES.en;
  const enDict = DICTIONARIES.en as Dictionary;

  let raw: RawEntry | undefined = dict[key];
  if (raw === undefined) {
    console.warn(`[i18n] Missing translation key "${key}" for language "${lang}"`);
    if (lang !== "en") {
      raw = enDict[key];
    }
  }

  if (raw === undefined) {
    return "";
  }

  let template = typeof raw === "string" ? raw : raw.text;

  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      const formatted = typeof v === "number" ? formatIndianNumber(v) : String(v);
      template = template.replaceAll(`{${k}}`, formatted);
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

const DISTRICT_MAP: Record<string, Record<LangCode, string>> = {
  Tumakuru: { en: "Tumakuru", kn: "ತುಮಕೂರು", hi: "तुमकुर" },
  "Bengaluru Urban": { en: "Bengaluru Urban", kn: "ಬೆಂಗಳೂರು ನಗರ", hi: "बेंगलुरु शहरी" },
  Mysuru: { en: "Mysuru", kn: "ಮೈಸೂರು", hi: "मैसूर" },
  Hassan: { en: "Hassan", kn: "ಹಾಸನ", hi: "हासन" },
  Mandya: { en: "Mandya", kn: "ಮಂಡ್ಯ", hi: "मंड्या" },
};

export function localizedDistrict(district: string, lang: LangCode): string {
  return DISTRICT_MAP[district]?.[lang] ?? district;
}

export function localeForLang(lang: LangCode): string {
  return lang === "kn" ? "kn-IN" : lang === "hi" ? "hi-IN" : "en-IN";
}

export function formatSignedRupees(amount: number): string {
  const rounded = Math.round(amount);
  const absFormatted = Math.abs(rounded).toLocaleString("en-IN");
  if (rounded > 0) return `+₹${absFormatted}`;
  if (rounded < 0) return `-₹${absFormatted}`;
  return `₹0`;
}

export function formatShortDateLocalized(iso: string, lang: LangCode): string {
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return iso;
  }
  try {
    const dt = new Date(Date.UTC(year, month, day));
    return new Intl.DateTimeFormat(localeForLang(lang), {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    }).format(dt);
  } catch {
    return iso;
  }
}

export function formatFullDateLocalized(iso: string, lang: LangCode): string {
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return iso;
  }
  try {
    const dt = new Date(Date.UTC(year, month, day));
    return new Intl.DateTimeFormat(localeForLang(lang), {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    })
      .format(dt)
      .replace(/,(\S)/g, ", $1");
  } catch {
    return iso;
  }
}
