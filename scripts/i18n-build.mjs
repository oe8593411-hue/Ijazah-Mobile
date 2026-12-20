// Merges the per-screen files in src/i18n/source into the Arabic and English message files.
// Run it after changing any source file:  node scripts/i18n-build.mjs
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sourceDir = join(root, "src/i18n/source");
const messagesDir = join(root, "src/i18n/messages");
const KEY = /^[a-z][A-Za-z0-9]*(\.[A-Za-z][A-Za-z0-9]*)+$/;

const ar = {};
const en = {};
const owner = new Map();
const problems = [];

const files = readdirSync(sourceDir).filter((name) => name.endsWith(".json")).sort();
for (const file of files) {
  const group = JSON.parse(readFileSync(join(sourceDir, file), "utf8"));
  for (const [key, value] of Object.entries(group)) {
    if (!KEY.test(key)) problems.push(`${file}: invalid key "${key}"`);
    if (owner.has(key)) problems.push(`${file}: "${key}" is also defined in ${owner.get(key)}`);
    owner.set(key, file);
    if (typeof value?.ar !== "string" || typeof value?.en !== "string") {
      problems.push(`${file}: "${key}" needs both "ar" and "en" strings`);
      continue;
    }
    ar[key] = value.ar;
    en[key] = value.en;
  }
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}

const sorted = (dict) => Object.fromEntries(Object.entries(dict).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
writeFileSync(join(messagesDir, "ar.json"), `${JSON.stringify(sorted(ar), null, 2)}\n`);
writeFileSync(join(messagesDir, "en.json"), `${JSON.stringify(sorted(en), null, 2)}\n`);
console.log(`Merged ${owner.size} keys from ${files.length} source files into ar.json and en.json.`);
