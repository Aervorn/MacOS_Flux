import { createInstance } from "i18next";
import { describe, expect, it } from "vitest";
import en from "./locales/en.json";
import fr from "./locales/fr.json";
import { formatSize } from "./format";

const size = (bytes: number, lng: "fr" | "en") => {
  const i = createInstance();
  void i.init({ lng, resources: { fr: { translation: fr }, en: { translation: en } }, interpolation: { escapeValue: false }, initAsync: false });
  return formatSize(bytes, i.t, lng);
};

const MB = 1024 ** 2;

describe("tailles", () => {
  it("suit la langue de l'interface", () => {
    expect(size(1.5 * MB, "fr")).toBe("1,5 Mo");
    expect(size(1.5 * MB, "en")).toBe("1.5 MB");
  });

  it("choisit l'unité", () => {
    expect(size(0, "en")).toBe("0 KB");
    expect(size(1, "en")).toBe("1 KB");
    expect(size(250 * MB, "fr")).toBe("250 Mo");
    expect(size(1024 * MB, "fr")).toBe("1 Go");
    expect(size(5.25 * 1024 * MB, "en")).toBe("5.3 GB");
  });
});
