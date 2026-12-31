import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import type { ArticleRow, ListQuery, Sidebar } from "../api";
import i18n from "../i18n";
import HomeView from "./HomeView";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));

const HOUR = 3600;
const article = (key: string, hoursAgo: number, more: Partial<ArticleRow> = {}): ArticleRow => ({
  key, title: `Article ${key}`, summary: "", source: "Source", feedUrl: "f", published: Date.now() / 1000 - hoursAgo * HOUR, openedAt: null,
  isRead: false, isStarred: false, thumb: null, author: null, link: null, readingMinutes: 1, otherSources: 0, ...more,
});
const many = (n: number) => Array.from({ length: n }, (_, i) => article(`n${i}`, 1));

let articles: ArticleRow[];
let root: Root;
let host: HTMLElement;
const onOpen = vi.fn();
const onSelect = vi.fn();
const onMenu = vi.fn();

const show = (unread: number, smart = 0) =>
  act(async () => {
    const smartFolders = [{ uid: "s", name: "Claude", symbol: null, colorName: null, unread: smart }];
    const sidebar: Sidebar = { unread, folders: [], feeds: [], tags: [], smartFolders };
    root.render(<HomeView sidebar={sidebar} reloadTick={0} onOpen={onOpen} onSelect={onSelect} onMenu={onMenu} />);
  });
const titles = () => [...host.querySelectorAll("h2")].map((h) => h.textContent);
const card = (key: string) => host.querySelector<HTMLElement>(`[data-article-key="${key}"]`)!;
const button = (text: string) => [...host.querySelectorAll("button")].find((b) => b.textContent === text);

beforeEach(async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.clearAllMocks();
  // jsdom ne calcule pas de mise en page : une fenêtre de taille fixe suffit ici (calcul testé dans home.test.ts)
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(1500);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(1000);
  await i18n.changeLanguage("fr");
  vi.mocked(invoke).mockImplementation(async (command, args) => {
    if (command === "reading_stats") return { receivedCount: 6 };
    const { selection } = (args as unknown as { query: ListQuery }).query;
    return selection.kind === "smart" ? [article("s1", 30)] : articles;
  });
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("ne montre pas les sections vides", async () => {
  articles = many(3);
  await show(3);
  expect(titles()).toEqual(["Non lus des dernières 24 heures"]);
  expect(button("Voir les 3 non lus")).toBeUndefined(); // tout est déjà affiché
});

it("range les sections dans l'ordre, sans répéter un sujet dans les non lus", async () => {
  articles = [article("sujet", 2, { otherSources: 3 }), ...many(2)];
  await show(3, 1);
  expect(titles()).toEqual(["Sujets du moment", "Non lus des dernières 24 heures", "Dossiers intelligents"]);
  expect(host.querySelectorAll('[data-article-key="sujet"]')).toHaveLength(1);
});

it("mène à tous les non lus quand il en reste", async () => {
  articles = many(60);
  await show(60);
  expect(host.querySelectorAll("[data-article-key]").length).toBeLessThan(60);
  await act(async () => button("Voir les 60 non lus")!.click());
  expect(onSelect).toHaveBeenCalledWith({ kind: "unread" });
});

it("ouvre un article et son menu depuis chaque section", async () => {
  articles = [article("sujet", 2, { otherSources: 1 }), article("n", 1)];
  await show(2, 1);
  for (const key of ["sujet", "n", "s1"]) {
    await act(async () => card(key).click());
    expect(onOpen).toHaveBeenLastCalledWith(key);
    await act(async () => void card(key).dispatchEvent(new MouseEvent("contextmenu", { bubbles: true })));
    expect(onMenu.mock.lastCall![1].key).toBe(key);
  }
});

it("dit simplement quand il n'y a rien", async () => {
  articles = [];
  await show(0);
  expect(host.textContent).toContain("Tu es à jour.");
});

it("complète avec des non lus plus anciens quand les récents ne remplissent pas la page", async () => {
  articles = [...many(2), article("ancien", 50)];
  await show(3);
  expect(titles()).toEqual(["Derniers non lus"]);
  expect(card("ancien")).not.toBeNull();
});
