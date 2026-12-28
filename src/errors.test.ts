import { createInstance } from "i18next";
import { describe, expect, it } from "vitest";
import en from "./locales/en.json";
import fr from "./locales/fr.json";
import { errorMessage } from "./errors";

const translator = (lng: "fr" | "en") => {
  const i = createInstance();
  void i.init({ lng, resources: { fr: { translation: fr }, en: { translation: en } }, interpolation: { escapeValue: false }, initAsync: false });
  return i.t;
};

describe("erreurs du cœur Rust", () => {
  it("traduit un code dans la langue de l'interface", () => {
    expect(errorMessage("flux:folder_missing", translator("fr"))).toBe("Ce dossier n'existe plus.");
    expect(errorMessage("flux:folder_missing", translator("en"))).toBe("This folder no longer exists.");
  });

  it("garde le détail technique, même avec un « | » ou un retour à la ligne", () => {
    expect(errorMessage("flux:db|a|b\nc", translator("en"))).toBe("Database error (a|b\nc).");
  });

  it("traduit les codes de flux et d'iCloud", () => {
    expect(errorMessage("feed:http:404", translator("en"))).toBe("The server answered with error 404.");
    expect(errorMessage("icloud_permission", translator("fr"))).toBe(fr.sync.permission);
  });

  it("affiche tel quel un texte inconnu", () => {
    expect(errorMessage("flux:nouveau", translator("fr"))).toBe("flux:nouveau");
    expect(errorMessage(new Error("Oups"), translator("fr"))).toBe("Oups");
  });
});
