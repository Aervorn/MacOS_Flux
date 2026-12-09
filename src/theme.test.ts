import { describe, expect, it } from "vitest";
import { migrateAccent, migrateAppearance } from "./theme";

describe("apparence", () => {
  it("garde clair, sombre et automatique", () => {
    expect(migrateAppearance("light")).toBe("light");
    expect(migrateAppearance("dark")).toBe("dark");
    expect(migrateAppearance("system")).toBe("system");
  });

  it("ramène les anciens thèmes à clair ou sombre", () => {
    expect(migrateAppearance("sepia")).toBe("light");
    expect(migrateAppearance("dawn")).toBe("light");
    expect(migrateAppearance("pureBlack")).toBe("dark");
    expect(migrateAppearance("nord")).toBe("dark");
    expect(migrateAppearance("forest")).toBe("dark");
  });

  it("retombe sur automatique pour une valeur inconnue", () => {
    expect(migrateAppearance("?")).toBe("system");
    expect(migrateAppearance(undefined)).toBe("system");
  });
});

describe("couleur d'accent", () => {
  it("garde les couleurs actuelles", () => {
    expect(migrateAccent("ocean")).toBe("ocean");
    expect(migrateAccent("system")).toBe("system");
  });

  it("reprend les anciennes couleurs", () => {
    expect(migrateAccent("theme")).toBe("system");
    expect(migrateAccent("blue")).toBe("ocean");
    expect(migrateAccent("violet")).toBe("aurora");
    expect(migrateAccent("pink")).toBe("rose");
    expect(migrateAccent("orange")).toBe("sunset");
    expect(migrateAccent("green")).toBe("forest");
  });

  it("retombe sur la couleur de macOS pour une valeur inconnue", () => {
    expect(migrateAccent("?")).toBe("system");
  });
});
