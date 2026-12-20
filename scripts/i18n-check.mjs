// Checks the interface messages.
//   node scripts/i18n-check.mjs              every language in APP_LANGUAGES
//   node scripts/i18n-check.mjs --locale=fr  one language
// Errors: a message file is missing or invalid, a key is missing, extra or empty, placeholders differ from
// Arabic, or the code calls t("key") with a key that is not defined.
// Warnings: a defined key is never used in code, Arabic letters in a left-to-right language, or a value
// identical to English.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const messagesDir = join(root, "src/i18n/messages");
const onlyLocale = process.argv.find((arg) => arg.startsWith("--locale="))?.slice("--locale=".length);
const RTL = new Set(["ar", "ur", "fa"]);
const ARABIC_LETTERS = /[؀-ۿ]/;

const load = (code) => JSON.parse(readFileSync(join(messagesDir, `${code}.json`), "utf8"));
const placeholders = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");

// Language codes come from APP_LANGUAGES in src/preferences.tsx.
const prefs = readFileSync(join(root, "src/preferences.tsx"), "utf8");
const codes = [...prefs.matchAll(/code: "([a-z]+)"/g)].map((m) => m[1]);

const ar = load("ar");
const en = load("en");
const errors = [];
const warnings = [];

// Code scan: every t("key") must be defined, and every defined key should appear in the code.
const sources = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      if (name !== "node_modules" && name !== "i18n") walk(path);
    } else if (/\.tsx?$/.test(name)) {
      sources.push(readFileSync(path, "utf8"));
    }
  }
};
for (const dir of ["app", "components", "src"]) walk(join(root, dir));
const code = sources.join("\n");
const calls = new Set([...code.matchAll(/\bt\(\s*"([^"]+)"/g)].map((m) => m[1]));
const literals = new Set([...code.matchAll(/"([a-z][A-Za-z0-9]*(?:\.[A-Za-z0-9]+)+)"/g)].map((m) => m[1]));
for (const key of calls) if (!(key in ar)) errors.push(`code calls t("${key}") but the key is not defined`);
for (const key of Object.keys(ar)) if (!literals.has(key)) warnings.push(`key not used in code: ${key}`);

for (const locale of codes.filter((c) => c !== "ar" && (!onlyLocale || c === onlyLocale))) {
  let dict;
  try {
    dict = load(locale);
  } catch {
    errors.push(`${locale}: messages/${locale}.json is missing or not valid JSON`);
    continue;
  }
  for (const key of Object.keys(ar)) {
    const value = dict[key];
    if (typeof value !== "string" || !value.trim()) {
      errors.push(`${locale}: missing or empty "${key}"`);
      continue;
    }
    if (placeholders(value) !== placeholders(ar[key])) errors.push(`${locale}: placeholders in "${key}" differ from Arabic`);
    if (!RTL.has(locale) && ARABIC_LETTERS.test(value) && !key.startsWith("brand.")) warnings.push(`${locale}: Arabic letters in "${key}"`);
    if (locale !== "en" && value === en[key] && /[A-Za-z]{4,}/.test(value)) warnings.push(`${locale}: same as English "${key}"`);
  }
  for (const key of Object.keys(dict)) if (!(key in ar)) errors.push(`${locale}: extra key "${key}"`);
}

const report = (title, items) => {
  if (!items.length) return;
  console.log(`${title} (${items.length}):`);
  for (const item of items.slice(0, 60)) console.log(`  ${item}`);
  if (items.length > 60) console.log(`  ... ${items.length - 60} more`);
};
report("Errors", errors);
report("Warnings", warnings);
console.log(errors.length ? `FAILED: ${errors.length} error(s).` : `OK: ${Object.keys(ar).length} keys checked for ${onlyLocale ?? `${codes.length - 1} languages`}.`);
process.exitCode = errors.length ? 1 : 0;
