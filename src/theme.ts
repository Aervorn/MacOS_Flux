import { getCurrentWindow } from "@tauri-apps/api/window";

/** Apparence : claire, sombre ou automatique (suit macOS, y compris le changement en cours de journée). */
export type Appearance = "system" | "light" | "dark";
/** Couleurs d'accent, les mêmes que Nuvora et Glypho (réglage `accent`). */
export type Theme = "system" | "aurora" | "ocean" | "forest" | "sunset" | "rose" | "graphite";

export const APPEARANCES: Appearance[] = ["system", "light", "dark"];

/** Teinte de chaque thème ; `null` : la couleur d'accentuation de macOS. */
export const THEME_ACCENTS: Record<Theme, string | null> = {
  system: null,
  aurora: "rgb(107 77 245)",
  ocean: "rgb(18 153 199)",
  forest: "rgb(51 158 107)",
  sunset: "rgb(237 120 46)",
  rose: "rgb(230 84 140)",
  graphite: "rgb(115 122 138)",
};

export const THEMES = Object.keys(THEME_ACCENTS) as Theme[];

/** Les réglages qui déterminent les couleurs de l'app. */
export interface ThemeChoice {
  appearance: Appearance;
  accent: Theme;
}

/** Anciens thèmes de Flux (jusqu'à la 0.11) : clairs ou sombres. */
const OLD_LIGHT = ["light", "sepia", "dawn"];
const OLD_DARK = ["dark", "pureBlack", "nord", "forest"];

/** Ancienne couleur d'accent, ramenée à la teinte la plus proche. */
const OLD_ACCENTS: Record<string, Theme> = {
  theme: "system",
  blue: "ocean",
  violet: "aurora",
  pink: "rose",
  red: "sunset",
  orange: "sunset",
  green: "forest",
};

/** Apparence valide : les anciens thèmes précis (Sépia, Nord…) deviennent Clair ou Sombre. */
export function migrateAppearance(value: unknown): Appearance {
  if (typeof value !== "string") return "system";
  if (APPEARANCES.includes(value as Appearance)) return value as Appearance;
  if (OLD_LIGHT.includes(value)) return "light";
  if (OLD_DARK.includes(value)) return "dark";
  return "system";
}

/** Couleur d'accent valide, en reprenant au besoin l'ancien réglage. */
export function migrateAccent(value: unknown): Theme {
  if (typeof value !== "string") return "system";
  if (THEMES.includes(value as Theme)) return value as Theme;
  return OLD_ACCENTS[value] ?? "system";
}

const STORAGE_KEY = "flux.themeChoice";
const FALLBACK: ThemeChoice = { appearance: "system", accent: "system" };

let applied: ThemeChoice | null = null;

/** Applique l'apparence et la couleur d'accent, sans relancer. Le clair / sombre est fait par le CSS
 * (`light-dark()` et `color-scheme`, d'après `data-appearance`) : rien à suivre ici. */
export function applyTheme(choice: { appearance: unknown; accent: unknown }) {
  const next: ThemeChoice = { appearance: migrateAppearance(choice.appearance), accent: migrateAccent(choice.accent) };
  const root = document.documentElement;
  root.dataset.appearance = next.appearance;
  const accent = THEME_ACCENTS[next.accent];
  if (accent) root.style.setProperty("--accent", accent);
  else root.style.removeProperty("--accent");

  if (!applied || applied.appearance !== next.appearance) {
    // La fenêtre aussi (boutons rouge / jaune / vert, menus) ; `null` : suit macOS
    const theme = next.appearance === "system" ? null : next.appearance;
    try {
      void getCurrentWindow().setTheme(theme).catch(() => undefined);
    } catch {
      /* hors Tauri */
    }
  }
  applied = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* sans importance */
  }
}

/** Dernier choix connu, pour le premier affichage avant la lecture des réglages. */
export function initialTheme(): ThemeChoice {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as { appearance?: unknown; accent?: unknown };
      return { appearance: migrateAppearance(parsed.appearance), accent: migrateAccent(parsed.accent) };
    }
    // Ancienne clé (Flux 0.8.5 et avant) : « light » ou « dark »
    const old = localStorage.getItem("flux.theme");
    if (old === "light" || old === "dark") return { ...FALLBACK, appearance: old };
  } catch {
    /* ignoré */
  }
  return FALLBACK;
}
