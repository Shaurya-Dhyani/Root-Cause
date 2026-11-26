import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import en from "./en.json" with { type: "json" };
import hi from "./hi.json" with { type: "json" };
import kn from "./kn.json" with { type: "json" };
import { DICTIONARIES, formatIndianNumber, formatINR, t, type LangCode } from "./index.ts";

const LANG_FILES: Record<LangCode, Record<string, unknown>> = {
  en,
  hi,
  kn,
};

function getAllSourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...getAllSourceFiles(full));
    } else if (
      (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) &&
      !entry.name.endsWith(".test.ts")
    ) {
      out.push(full);
    }
  }
  return out;
}

test("all language files have identical key sets", () => {
  const enKeys = Object.keys(en).sort();
  const hiKeys = Object.keys(hi).sort();
  const knKeys = Object.keys(kn).sort();

  const missingInHi = enKeys.filter((k) => !hiKeys.includes(k));
  const extraInHi = hiKeys.filter((k) => !enKeys.includes(k));
  const missingInKn = enKeys.filter((k) => !knKeys.includes(k));
  const extraInKn = knKeys.filter((k) => !enKeys.includes(k));

  assert.deepEqual(missingInHi, [], `Keys missing in hi.json: ${missingInHi.join(", ")}`);
  assert.deepEqual(extraInHi, [], `Extra keys in hi.json: ${extraInHi.join(", ")}`);
  assert.deepEqual(missingInKn, [], `Keys missing in kn.json: ${missingInKn.join(", ")}`);
  assert.deepEqual(extraInKn, [], `Extra keys in kn.json: ${extraInKn.join(", ")}`);
});

test("every literal t() key referenced in app/ exists in en, hi, and kn", () => {
  const appDir = path.resolve(process.cwd(), "app");
  const files = getAllSourceFiles(appDir);
  const literalKeyRegex = /\bt\(\s*[a-zA-Z0-9_]+\s*,\s*"([^"]+)"/g;
  const usedKeys = new Set<string>();

  for (const file of files) {
    const src = fs.readFileSync(file, "utf8");
    let match: RegExpExecArray | null;
    while ((match = literalKeyRegex.exec(src)) !== null) {
      usedKeys.add(match[1]);
    }
  }

  assert.ok(usedKeys.size > 0, "Expected to find t() calls in app/");
  for (const lang of ["en", "hi", "kn"] as const) {
    const dict = LANG_FILES[lang];
    const missing = [...usedKeys].filter((k) => !(k in dict));
    assert.deepEqual(
      missing,
      [],
      `UI keys missing in ${lang}.json: ${missing.join(", ")}`
    );
  }
});

test("t() interpolates variables and formats numbers with Indian digit grouping", () => {
  assert.equal(formatIndianNumber(3300), "3,300");
  assert.equal(formatIndianNumber(125000), "1,25,000");
  assert.equal(formatINR(125000), "₹1,25,000");
  assert.equal(formatINR(-92), "-₹92");

  for (const lang of ["en", "hi", "kn"] as const) {
    const rise = t(lang, "reason_PRICE_EXPECTED_TO_RISE", {
      pct: "5.8",
      peak: 125000,
      days: 21,
    });
    assert.ok(rise.includes("5.8"), `${lang} rise missing pct: ${rise}`);
    assert.ok(rise.includes("1,25,000"), `${lang} rise missing Indian grouping: ${rise}`);
    assert.ok(rise.includes("21"), `${lang} rise missing days: ${rise}`);
    assert.ok(!/\{[^}]+\}/.test(rise), `${lang} rise has unreplaced braces: ${rise}`);

    const chartTitle = t(lang, "chart_title", { days: 21 });
    assert.ok(chartTitle.includes("21"), `${lang} chart_title missing days: ${chartTitle}`);
    assert.ok(!/\{[^}]+\}/.test(chartTitle), `${lang} chart_title has braces: ${chartTitle}`);

    const alertActive = t(lang, "alert_active", { target: 3300 });
    assert.ok(alertActive.includes("3,300"), `${lang} alert_active missing target: ${alertActive}`);
    assert.ok(!/\{[^}]+\}/.test(alertActive), `${lang} alert_active has braces: ${alertActive}`);

    const dist = t(lang, "distance_km", { km: 65.8 });
    assert.ok(dist.includes("65.8"), `${lang} distance_km missing km: ${dist}`);
    assert.ok(!/\{[^}]+\}/.test(dist), `${lang} distance_km has braces: ${dist}`);

    const tip = t(lang, "better_mandi_tip", {
      mandi: "Mysuru",
      km: 45.2,
      price: 3800,
      gain: 336,
    });
    assert.ok(tip.includes("Mysuru"), `${lang} better_mandi_tip missing mandi: ${tip}`);
    assert.ok(tip.includes("3,800"), `${lang} better_mandi_tip missing price: ${tip}`);
    assert.ok(tip.includes("336"), `${lang} better_mandi_tip missing gain: ${tip}`);
    assert.ok(!/\{[^}]+\}/.test(tip), `${lang} better_mandi_tip has braces: ${tip}`);
  }
});

test("t() falls back to English string, never returns raw key, and warns on missing key", () => {
  const warnings: string[] = [];
  const origWarn = console.warn;
  console.warn = (...args: unknown[]) => {
    warnings.push(args.map(String).join(" "));
  };

  const savedKnAppName = DICTIONARIES.kn.app_name;
  try {
    // 1. Missing in kn -> falls back to English string + logs warning
    delete DICTIONARIES.kn.app_name;
    const fallbackResult = t("kn", "app_name");
    assert.equal(fallbackResult, "Root Cause");
    assert.ok(
      warnings.some((w) => w.includes("app_name") && w.includes("kn")),
      "Expected console.warn for missing kn key"
    );

    // 2. Missing in all languages -> never returns raw key + logs warning
    warnings.length = 0;
    const unknownResult = t("en", "totally_missing_key_123");
    assert.notEqual(unknownResult, "totally_missing_key_123");
    assert.equal(unknownResult, "");
    assert.ok(
      warnings.some((w) => w.includes("totally_missing_key_123")),
      "Expected console.warn for unknown key"
    );
  } finally {
    DICTIONARIES.kn.app_name = savedKnAppName;
    console.warn = origWarn;
  }
});
