import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import type { BackupInfo, Prefs, SidebarFeed, SyncStatus } from "../api";
import i18n from "../i18n";
import SettingsScreen, { type RevealedSection } from "./SettingsScreen";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));
vi.mock("@tauri-apps/plugin-dialog", () => ({ ask: vi.fn(async () => true) }));
vi.mock("../updater", async () => {
  const { createUpdater } = await import("aervorn-ui");
  return {
    updater: createUpdater({
      name: "Flux",
      backend: { check: async () => null, install: async () => undefined, relaunch: async () => undefined },
      version: async () => "1.0.0",
      identifier: async () => "test",
      dev: true,
      language: () => "fr",
    }),
  };
});

const PREFS = {
  refreshMinutes: 30, retentionDays: 60, markReadDelay: 0, imageCacheLimitMb: 1024, readerWidth: "wide", summaryLines: 2,
  readerFontSize: 17, archiveFavorites: true, groupDuplicates: true, duplicateSensitivity: 1, backupEnabled: true, backupKeep: 7,
  backupIncludeArchive: true, autoMarkReadEnabled: false, autoMarkReadDays: 7, offlineEnabled: false, appearance: "dark",
  accent: "system", syncEnabled: true, uiFont: "system", articleFont: "atkinson", sidebarDensity: "normal", notifyEnabled: true,
  notifyAll: true, notifyFeeds: [], notifyFolders: [], notifySmartFolders: [], notifyKeywords: [], menuBar: true, notifyInFront: false,
  autoSummarize: false,
} as unknown as Prefs;

const file = (stamp: string) => ({ name: `Flux ${stamp}.zip`, device: "Mac", path: `/b/${stamp}`, size: 1_000_000, modified: 0, downloaded: true });
const FEEDS = [{ url: "f1", title: "Un" }, { url: "f2", title: "Deux" }] as SidebarFeed[];
let backup: BackupInfo;
let sync: SyncStatus;
let permission: string;

let root: Root;
let host: HTMLElement;
const onPrefs = vi.fn();
const onClose = vi.fn();

const show = (reveal: RevealedSection | null = null, prefs = PREFS) =>
  act(async () => {
    root.render(
      <SettingsScreen
        reveal={reveal} prefs={prefs} onPrefs={onPrefs} onTheme={vi.fn()} onDuplicates={vi.fn()} feeds={FEEDS} folders={[]}
        smartFolders={[]} onChanged={vi.fn()} onClose={onClose}
      />,
    );
  });

const heads = () => [...host.querySelectorAll<HTMLButtonElement>(".settings-section-head")];
const head = (title: string) => heads().find((h) => h.querySelector(".settings-section-title")?.textContent === title)!;
const summary = (title: string) => head(title).querySelector(".settings-section-summary")!;
const button = (text: string) => [...host.querySelectorAll("button")].find((b) => b.textContent === text)!;
const click = (el: HTMLElement) => act(async () => el.click());
const wait = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
const select = (label: string) => host.querySelector<HTMLSelectElement>(`select[aria-label="${label}"]`)!;
const pick = (el: HTMLSelectElement, value: string) =>
  act(async () => {
    el.value = value;
    el.dispatchEvent(new Event("change", { bubbles: true }));
  });
const escape = () => act(async () => void window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));

beforeEach(async () => {
  vi.useFakeTimers();
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  Element.prototype.scrollIntoView = vi.fn();
  localStorage.clear();
  await i18n.changeLanguage("fr");
  vi.clearAllMocks();
  backup = { working: false, error: null, lastBackup: Date.now() / 1000 - 5 * 3600, icloudAvailable: true, backups: [file("2026-12-31 09.12"), file("2026-12-30 09.09")] };
  sync = { syncing: false, lastSync: Date.now() / 1000 - 60, error: null, others: [], incompatible: [], icloudAvailable: true };
  permission = "authorized";
  vi.mocked(invoke).mockImplementation(async (command: string) => {
    switch (command) {
      case "backup_status": return backup;
      case "sync_status": return { ...sync };
      case "notification_permission": return permission;
      case "ai_status": return "available";
      case "get_launch_at_login": return false;
      case "list_filters":
      case "list_smart_folders": return [];
      case "restore_backup": return true;
      default: return null;
    }
  });
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.useRealTimers();
});

describe("sections", () => {
  it("se suivent dans l'ordre choisi, la première seule ouverte", async () => {
    await show();
    expect(heads().map((h) => h.querySelector(".settings-section-title")!.textContent)).toEqual([
      "Apparence", "Lecture", "Flux", "Filtres", "Notifications", "Sauvegarde", "Synchronisation", "Mises à jour",
    ]);
    expect(heads().map((h) => h.getAttribute("aria-expanded"))).toEqual(["true", ...Array(7).fill("false")]);
  });

  it("« reveal » déplie la section demandée, sans le retenir", async () => {
    await show("filters");
    expect(head("Filtres").getAttribute("aria-expanded")).toBe("true");
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem("settings-section:filters")).toBeNull();
  });

  it("replier Filtres pendant une modification rend Échap aux réglages", async () => {
    await show("filters");
    await click(button("Ajouter une règle"));
    await click(head("Filtres"));
    await escape();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("Échap ferme d'abord le formulaire des filtres", async () => {
    await show("filters");
    await click(button("Ajouter une règle"));
    await escape();
    expect(onClose).not.toHaveBeenCalled();
    await escape();
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("résumés", () => {
  it("montrent les valeurs, sections repliées", async () => {
    await show();
    await click(head("Apparence"));
    expect(summary("Apparence").textContent).toBe("Sombre · Français");
    expect(summary("Lecture").textContent).toBe("Atkinson · 17 px");
    expect(summary("Filtres").textContent).toBe("Aucune règle · Aucun dossier intelligent");
    expect(summary("Notifications").textContent).toBe("Activées · Tous les flux");
    expect(summary("Sauvegarde").textContent).toBe("Dernière : il y a 5 heures");
  });

  it("montrent les erreurs, dès qu'elles arrivent", async () => {
    permission = "denied";
    await show();
    expect(summary("Notifications").querySelector(".error-text")?.textContent).toBe("Refusées par macOS");
    backup = { ...backup, error: "icloud_unavailable" };
    sync = { ...sync, error: "icloud_unavailable" };
    await wait(3000);
    for (const title of ["Sauvegarde", "Synchronisation"]) {
      expect(summary(title).querySelector(".error-text")?.textContent).toBe(i18n.t("sync.icloudUnavailable"));
    }
  });
});

describe("sauvegardes disponibles", () => {
  it("gardent la sauvegarde choisie au rechargement, et restaurent celle-là", async () => {
    await show();
    await click(head("Sauvegarde"));
    await pick(select("Sauvegardes disponibles"), "/b/2026-12-30 09.09");
    backup = { ...backup, backups: [file("2026-12-31 18.00"), ...backup.backups] };
    await wait(3000);
    expect(select("Sauvegardes disponibles").options).toHaveLength(3);
    expect(select("Sauvegardes disponibles").value).toBe("/b/2026-12-30 09.09");
    // Même repliée puis rouverte
    await click(head("Sauvegarde"));
    await click(head("Sauvegarde"));
    await click(button("Restaurer"));
    expect(invoke).toHaveBeenCalledWith("restore_backup", { path: "/b/2026-12-30 09.09" });
  });

  it("reviennent à la plus récente si la sauvegarde choisie n'existe plus", async () => {
    await show();
    await click(head("Sauvegarde"));
    await pick(select("Sauvegardes disponibles"), "/b/2026-12-30 09.09");
    backup = { ...backup, backups: [file("2026-12-31 09.12")] };
    await wait(3000);
    expect(select("Sauvegardes disponibles").value).toBe("/b/2026-12-31 09.12");
  });
});

describe("anciens articles", () => {
  const label = "Marquer comme lus les articles de plus de";
  it("« Jamais » coupe le réglage sans toucher au délai", async () => {
    await show(null, { ...PREFS, autoMarkReadEnabled: true });
    await click(head("Flux"));
    expect(select(label).value).toBe("7");
    await pick(select(label), "0");
    expect(onPrefs).toHaveBeenLastCalledWith({ autoMarkReadEnabled: false });
    await pick(select(label), "14");
    expect(onPrefs).toHaveBeenLastCalledWith({ autoMarkReadEnabled: true, autoMarkReadDays: 14 });
  });
});

describe("listes à cocher", () => {
  const box = (group: string, title: string) =>
    [...host.querySelectorAll(`[role="group"][aria-label^="${group}"] label`)].find((l) => l.textContent === title)!.querySelector("input")!;

  it("notifications : cocher ou décocher garde les autres choix, même un flux absent de la liste", async () => {
    await show(null, { ...PREFS, notifyAll: false, notifyFeeds: ["absent", "f2"] });
    await click(head("Notifications"));
    const group = i18n.t("notifications.feeds");
    expect(box(group, "Deux").checked).toBe(true);
    await click(box(group, "Un"));
    expect(onPrefs).toHaveBeenLastCalledWith({ notifyFeeds: ["absent", "f2", "f1"] });
    await click(box(group, "Deux"));
    expect(onPrefs).toHaveBeenLastCalledWith({ notifyFeeds: ["absent"] });
  });

  it("filtres : une règle garde les flux cochés", async () => {
    await show("filters");
    await click(button("Ajouter une règle"));
    const group = i18n.t("filters.feeds");
    await click(box(group, "Un"));
    await click(box(group, "Deux"));
    await click(box(group, "Un"));
    expect([box(group, "Un").checked, box(group, "Deux").checked]).toEqual([false, true]);
  });
});
