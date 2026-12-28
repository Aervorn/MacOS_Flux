// Vérifie que fr.json et en.json ont exactement les mêmes clés, et que chaque code d'erreur du Rust a sa traduction.
import { readdirSync, readFileSync } from "node:fs";

const load = (lang) => JSON.parse(readFileSync(new URL(`../src/locales/${lang}.json`, import.meta.url), "utf8"));
const keys = (obj, prefix = "") =>
  Object.entries(obj).flatMap(([k, v]) =>
    typeof v === "object" && v !== null ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );

const fr = new Set(keys(load("fr")));
const en = new Set(keys(load("en")));
const missingEn = [...fr].filter((k) => !en.has(k));
const missingFr = [...en].filter((k) => !fr.has(k));

if (missingEn.length || missingFr.length) {
  if (missingEn.length) console.error("Clés absentes de en.json :", missingEn.join(", "));
  if (missingFr.length) console.error("Clés absentes de fr.json :", missingFr.join(", "));
  process.exit(1);
}
console.log(`i18n OK : ${fr.size} clés dans chaque langue.`);

// Codes écrits `flux:<code>` ou `Error::Code("<code>")` dans le Rust ↔ `errors.codes`
const root = new URL("../", import.meta.url);
const used = new Set();
for (const dir of ["crates/flux-core/src", "src-tauri/src"]) {
  for (const file of readdirSync(new URL(dir, root), { recursive: true })) {
    if (!file.endsWith(".rs")) continue;
    const source = readFileSync(new URL(`${dir}/${file}`, root), "utf8");
    for (const m of source.matchAll(/"flux:([a-z_]+)|Error::Code\("([a-z_]+)"\)/g)) used.add(m[1] ?? m[2]);
  }
}
const translated = new Set(Object.keys(load("fr").errors.codes));
const untranslated = [...used].filter((c) => !translated.has(c));
const unused = [...translated].filter((c) => !used.has(c));
if (untranslated.length || unused.length) {
  if (untranslated.length) console.error("Codes d'erreur sans traduction :", untranslated.join(", "));
  if (unused.length) console.error("Codes d'erreur inutilisés :", unused.join(", "));
  process.exit(1);
}
console.log(`Erreurs OK : ${used.size} codes traduits.`);
