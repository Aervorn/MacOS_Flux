import { invoke } from "@tauri-apps/api/core";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import fr from "./locales/fr.json";
import en from "./locales/en.json";

export type Lang = "fr" | "en";
/** Réglage de langue : « system » suit la langue de macOS. */
export type LangChoice = "system" | Lang;
export const LANG_CHOICES: LangChoice[] = ["system", "fr", "en"];
const STORAGE_KEY = "flux.lang";

function savedChoice(): LangChoice | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return LANG_CHOICES.includes(saved as LangChoice) ? (saved as LangChoice) : null;
  } catch {
    return null; // stockage indisponible
  }
}

/** Français si macOS est en français, anglais pour toutes les autres langues. */
const systemLang = (): Lang => (navigator.language.toLowerCase().startsWith("fr") ? "fr" : "en");
const resolve = (choice: LangChoice): Lang => (choice === "system" ? systemLang() : choice);

/** Réglage actuel ; « system » tant que rien n'a été choisi. */
export const langChoice = (): LangChoice => savedChoice() ?? "system";

/** Langue à afficher : celle choisie, sinon celle du système. */
export const initialLang = (): Lang => resolve(langChoice());

void i18n.use(initReactI18next).init({
  resources: { fr: { translation: fr }, en: { translation: en } },
  lng: initialLang(),
  fallbackLng: "fr",
  interpolation: { escapeValue: false },
});

/** Vrai si l'utilisateur a déjà fait un choix dans cette app, « Système » compris. */
export const hasSavedLang = (): boolean => savedChoice() !== null;

export function setLang(choice: LangChoice) {
  const lang = resolve(choice);
  void i18n.changeLanguage(lang);
  // Textes des notifications et du menu de la barre des menus (hors Tauri : sans effet)
  invoke("set_ui_language", { lang }).catch(() => undefined);
  document.documentElement.lang = lang;
  try {
    localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    /* sans importance */
  }
}

document.documentElement.lang = i18n.language;
export default i18n;
