import { describe, expect, it } from "vitest";
import { fitHome, type HomeContent, type HomeLayout } from "./home";

/** Hauteur des blocs que `fitHome` a choisis, d'après les tailles de HomeView.module.css. */
function used(l: HomeLayout, c: HomeContent) {
  const lead = c.topics > 0 && l.topics === "lead";
  const rows = Math.max(lead ? 2 : 0, Math.ceil((l.recent + (lead ? 2 : 0)) / l.columns));
  const topics = c.topics === 0 || lead ? 0 : l.topics === "row" ? l.topicImage + 98 : Math.ceil(c.topics / l.topicColumns) * 74 + 1;
  const lines = Math.max(0, ...c.folders.map((n) => Math.ceil(Math.min(n, l.briefs) / l.briefColumns)));
  const folderRows = Math.ceil(c.folders.length / l.folderColumns);
  const folders = folderRows === 0 ? 0 : folderRows * (42 + 74 * lines) + (folderRows - 1) * 12;
  return topics + folders + rows * l.cardHeight + Math.max(0, rows - 1) * 8;
}

const FOLDERS = [[], [3], [6], [3, 3], [3, 1, 3]];

describe("fitHome", () => {
  it("remplit la fenêtre sans la dépasser, quelles que soient les sections", () => {
    // Fenêtres de 1800 × 1070 et 1500 × 1000, titres et marges déduits
    for (const [width, height] of [[1470, 760], [1170, 690]]) {
      for (const topics of [0, 1, 2, 3, 4, 5, 6]) {
        for (const folders of FOLDERS) {
          const content = { topics, recent: 60, folders };
          const total = used(fitHome(width, height, content), content);
          expect(total, JSON.stringify(content)).toBeLessThanOrEqual(height);
          expect(height - total, JSON.stringify(content)).toBeLessThan(8); // arrondi des hauteurs
        }
      }
    }
  });

  it("place un ou deux sujets à côté des non lus, et les autres en rangée", () => {
    const topics = (n: number, width = 1470) => fitHome(width, 760, { topics: n, recent: 60, folders: [] }).topics;
    expect([1, 2, 3, 6].map((n) => topics(n))).toEqual(["lead", "lead", "row", "row"]);
    expect(topics(6, 860)).toBe("compact");
    expect(topics(1, 600)).toBe("compact");
  });

  it("n'étire pas sans fin les cartes quand il y a peu d'articles", () => {
    const l = fitHome(1470, 760, { topics: 0, recent: 2, folders: [] });
    expect(l.recent).toBe(2);
    expect(l.cardHeight).toBe(220);
  });

  it("montre toujours au moins une rangée, même dans une fenêtre trop petite", () => {
    const l = fitHome(600, 50, { topics: 6, recent: 20, folders: [3, 3] });
    expect(l.recent).toBe(1);
    expect(l.briefs).toBe(1);
  });
});
