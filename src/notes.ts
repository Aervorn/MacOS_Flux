/**
 * Notes de version des mises à jour.
 *
 * Le champ `notes` de latest.json (écrit par scripts/make-dmg.sh) contient les deux langues :
 *
 *     <!-- lang:en -->
 *     - Fix: …
 *     <!-- lang:fr -->
 *     - Correction : …
 *
 * L'interface n'affiche que la section de la langue choisie (l'anglais si elle manque).
 */
export function notesFor(notes: string, lang: string): string {
  const sections = new Map<string, string>();
  const parts = notes.split(/<!--\s*lang:([a-z]{2})\s*-->/);
  // parts = [avant, langue, texte, langue, texte…]
  for (let i = 1; i < parts.length; i += 2) sections.set(parts[i], parts[i + 1].trim());
  if (sections.size === 0) return notes.trim();
  return sections.get(lang) ?? sections.get("en") ?? [...sections.values()][0];
}

export type Inline = { text: string; bold?: boolean; code?: boolean };
export type NoteBlock = { kind: "item" | "para"; parts: Inline[] };

/** Markdown très simple des notes : listes « - », **gras** et `code`. */
export function parseNotes(text: string): NoteBlock[] {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const item = line.startsWith("- ") || line.startsWith("* ");
      return { kind: item ? "item" : "para", parts: inline(item ? line.slice(2) : line) } as NoteBlock;
    });
}

function inline(text: string): Inline[] {
  const out: Inline[] = [];
  const re = /\*\*([^*]+)\*\*|`([^`]+)`|\[([^\]]+)\]\([^)]+\)/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) out.push({ text: text.slice(last, m.index) });
    if (m[1]) out.push({ text: m[1], bold: true });
    else if (m[2]) out.push({ text: m[2], code: true });
    else out.push({ text: m[3] });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}
