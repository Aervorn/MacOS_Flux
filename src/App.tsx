import { useCallback, useEffect, useRef, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { useTranslation } from "react-i18next";
import i18next from "i18next";
import { api, sameSelection, updatesEnabled, type UpdateInfo } from "./api";
import type { AppInfo, ArticleRow, Prefs, Selection, Sidebar as SidebarData } from "./api";
import { hasSavedLang, setLang } from "./i18n";
import { errorMessage } from "./errors";
import { applyTheme } from "./theme";
import { applyLook } from "./fonts";
import ArticleList from "./components/ArticleList";
import Resizer from "./components/Resizer";
import Sidebar from "./components/Sidebar";
import AddFeedDialog from "./components/AddFeedDialog";
import SettingsScreen, { type Section } from "./components/SettingsScreen";
import ContextMenu, { type MenuItem } from "./components/ContextMenu";
import { BarChart3, Compass, Download, Info, RefreshCw, Settings, SlidersHorizontal, Upload } from "lucide-react";
import { ConfirmDialog, InfoDialog, PromptDialog } from "./components/Dialogs";
import { Toaster, UpdateNotes, showToast } from "aervorn-ui";
import FolderStyleDialog from "./components/FolderStyleDialog";
import SmartFolderDialog from "./components/SmartFolderDialog";
import { open as openFile, save as saveFile } from "@tauri-apps/plugin-dialog";
import { articleMenu, articlesMenu, feedMenu, folderMenu, smartFolderMenu, tagMenu, type Ask, type MenuContext } from "./menus";
import Reader from "./components/Reader";
import HomeView from "./components/HomeView";
import Toolbar from "./components/Toolbar";
import Onboarding from "./components/Onboarding";
import StatsDialog from "./components/StatsDialog";
import AboutDialog from "./components/AboutDialog";
import { prepareOffline } from "./offline";
import styles from "./App.module.css";

export default function App() {
  const { t, i18n } = useTranslation();
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  const [sidebar, setSidebar] = useState<SidebarData | null>(null);
  const [selection, setSelection] = useState<Selection>({ kind: "home" }); // l'accueil au lancement
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [articles, setArticles] = useState<ArticleRow[]>([]);
  // L'article ouvert dans le lecteur, les articles sélectionnés (⌘-clic, ⇧-clic…) et le curseur du clavier.
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [cursorKey, setCursorKey] = useState<string | null>(null);
  const anchorRef = useRef<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [info, setInfo] = useState<AppInfo | null>(null);
  const [tour, setTour] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [update, setUpdate] = useState<string | null>(null);
  const [updateNotes, setUpdateNotes] = useState("");
  // La fenêtre de mise à jour ne s'ouvre que sur demande (barre latérale, menu, clic sur la notification) ;
  // une recherche automatique change seulement la barre latérale.
  const [updateOpen, setUpdateOpen] = useState(false);
  const [upToDate, setUpToDate] = useState(false);
  const [swiftImport, setSwiftImport] = useState<{ available: boolean; dismissed: boolean }>({ available: false, dismissed: false });
  const [refreshing, setRefreshing] = useState(false);
  const [showAddFeed, setShowAddFeed] = useState(false);
  const [menu, setMenu] = useState<{ x: number; y: number; items: MenuItem[] } | null>(null);
  const [asking, setAsking] = useState<Ask | null>(null);
  const [settings, setSettings] = useState<Section | null>(null);
  /** Résultat d'une recherche de mise à jour : `null` si Flux est à jour. */
  const showUpdate = useCallback((u: UpdateInfo | null) => {
    setUpdate(u?.version ?? null);
    setUpdateNotes(u?.notes ?? "");
    setUpToDate(!u);
  }, []);
  // Messages brefs (erreur d'une action, confirmation) : un toast, pas une fenêtre
  const setNotice = (message: string | null) => {
    if (message) showToast(message);
  };

  // La clé sélectionnée sert à garder l'article visible à la prochaine requête, sans la relancer.
  const selectedKeyRef = useRef<string | null>(null);
  selectedKeyRef.current = selectedKey;

  const loadSettings = useCallback(async () => {
    const { prefs: loaded, language } = await api.settings();
    setPrefs(loaded);
    applyTheme(loaded);
    if ((language === "fr" || language === "en") && !hasSavedLang()) setLang(language);
  }, []);

  const loadSidebar = useCallback(async () => setSidebar(await api.sidebar()), []);

  useEffect(() => {
    api.appInfo().then(setInfo).catch(() => setInfo(null)); // hors Tauri (navigateur seul), on ignore
    if (updatesEnabled) api.checkUpdate().then(showUpdate).catch(() => undefined); // silencieux : pas de réseau, ou hors Tauri
    api.swiftImportStatus().then(setSwiftImport).catch(() => undefined);
    api.archivePending().catch(() => undefined); // favoris arrivés par la synchro ou l'import
    api.setUiLanguage(i18next.language).catch(() => undefined); // notifications et barre des menus
    loadSettings().catch((e) => setNotice(errorMessage(e, t)));
    loadSidebar().catch((e) => setNotice(errorMessage(e, t)));
  }, [loadSettings, loadSidebar]);

  useEffect(() => {
    const id = setTimeout(() => setDebouncedSearch(search), 200);
    return () => clearTimeout(id);
  }, [search]);

  // Polices et densité : à l'ouverture, puis à chaque changement dans les réglages.
  useEffect(() => {
    if (prefs) applyLook(prefs);
  }, [prefs?.uiFont, prefs?.articleFont, prefs?.sidebarDensity]); // eslint-disable-line react-hooks/exhaustive-deps

  const canHideRead = selection.kind === "all" || selection.kind === "folder" || selection.kind === "feed" || selection.kind === "smart";
  // Un dossier intelligent supprimé (ici ou dans les réglages) ne reste pas affiché.
  useEffect(() => {
    if (selection.kind === "smart" && sidebar && !sidebar.smartFolders.some((f) => f.uid === selection.uid)) {
      setSelection({ kind: "all" });
    }
  }, [sidebar, selection]);
  const hideRead = (prefs?.hideRead ?? false) && canHideRead;
  const hideTagged = prefs?.hideTaggedFavorites ?? false;
  const ready = prefs !== null;

  useEffect(() => {
    if (!ready) return;
    if (selection.kind === "home") {
      setArticles([]); // l'accueil charge ses propres articles
      return;
    }
    let cancelled = false;
    api
      .articles({
        selection,
        search: debouncedSearch,
        searchTitle: prefs?.searchInTitle ?? true,
        searchBody: prefs?.searchInBody ?? true,
        hideRead,
        hideTaggedFavorites: hideTagged,
        sticky: selectedKeyRef.current ? [selectedKeyRef.current] : [],
      })
      .then((rows) => {
        if (!cancelled) setArticles(rows);
      })
      .catch((e) => setNotice(errorMessage(e, t)));
    return () => {
      cancelled = true;
    };
  }, [ready, selection, debouncedSearch, prefs?.searchInTitle, prefs?.searchInBody, hideRead, hideTagged, reloadTick]); // eslint-disable-line react-hooks/exhaustive-deps

  // Après une action (lu, favori, tags…) : compteurs et liste à jour.
  const refresh = useCallback(() => {
    loadSidebar().catch((e) => setNotice(errorMessage(e, t)));
    setReloadTick((n) => n + 1);
  }, [loadSidebar]);

  const markAllRead = async () => {
    if (selection.kind === "home") return; // rien de précis à marquer depuis l'accueil
    try {
      await api.markAllRead(selection, prefs?.hideTaggedFavorites ?? false);
      refresh();
    } catch (e) {
      setNotice(errorMessage(e, t));
    }
  };

  // Actualisation de tous les flux, puis compteurs et liste à jour.
  // Connexion : on vérifie vraiment (le navigateur intégré ne prévient pas toujours d'une coupure).
  const [online, setOnline] = useState(true);
  const checkOnline = useCallback(async () => {
    const ok = await api.isOnline().catch(() => navigator.onLine);
    setOnline(ok);
    return ok;
  }, []);

  const refreshFeeds = useCallback(
    async (manual = false) => {
      if (!(await checkOnline())) {
        if (manual) setNotice(t("offline.refresh"));
        return; // hors ligne : on garde ce qui est déjà là
      }
      setRefreshing(true);
      try {
        const report = await api.refreshAll();
        if (report.added > 0 || report.failed > 0) refresh();
      } catch (e) {
        setNotice(errorMessage(e, t));
      } finally {
        setRefreshing(false);
      }
      // Lecture hors ligne (si activée) et taille du cache d'images : sans bloquer l'interface
      void prepareOffline();
    },
    [refresh, t, checkOnline],
  );

  // Connexion perdue ou retrouvée : indicateur « Hors ligne », et actualisation au retour.
  const wasOnline = useRef(true);
  useEffect(() => {
    const check = () =>
      void checkOnline().then((ok) => {
        if (ok && !wasOnline.current) void refreshFeedsRef.current();
        wasOnline.current = ok;
      });
    check();
    const id = setInterval(check, 15_000);
    window.addEventListener("online", check);
    window.addEventListener("offline", check);
    window.addEventListener("focus", check);
    return () => {
      clearInterval(id);
      window.removeEventListener("online", check);
      window.removeEventListener("offline", check);
      window.removeEventListener("focus", check);
    };
  }, [checkOnline]);
  const refreshFeedsRef = useRef(refreshFeeds);
  refreshFeedsRef.current = refreshFeeds;

  // Au lancement (une fois les réglages chargés). Ensuite, le cœur Rust actualise à intervalle
  // régulier, même fenêtre fermée (barre des menus), et prévient l'interface.
  useEffect(() => {
    if (!ready) return;
    void refreshFeeds();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  useEffect(() => {
    let off: (() => void) | undefined;
    listen("feeds-refreshed", () => {
      refresh();
      void prepareOffline();
    })
      .then((un) => (off = un))
      .catch(() => undefined);
    return () => off?.();
  }, [refresh]);

  // Un article a été marqué comme lu depuis la petite fenêtre de la barre des menus
  useEffect(() => {
    let off: (() => void) | undefined;
    listen("articles-changed", () => refresh())
      .then((un) => (off = un))
      .catch(() => undefined);
    return () => off?.();
  }, [refresh]);

  // Synchro iCloud : un autre Mac a changé des choses (la liste se recharge ; les nouveaux flux
  // sont actualisés), et on resynchronise au retour dans l'app.
  const syncEnabled = prefs?.syncEnabled ?? false;
  useEffect(() => {
    let off: (() => void) | undefined;
    listen<number>("sync-changed", (e) => {
      refresh();
      if (e.payload > 0) void refreshFeeds();
    })
      .then((un) => (off = un))
      .catch(() => undefined);
    const onFocus = () => {
      if (syncEnabled) api.syncNow().catch(() => undefined);
    };
    window.addEventListener("focus", onFocus);
    return () => {
      off?.();
      window.removeEventListener("focus", onFocus);
    };
  }, [refresh, refreshFeeds, syncEnabled]);

  const menuContext = (): MenuContext => ({
    t,
    sidebar,
    selection,
    refresh,
    select: (s) => {
      setSelection(s);
      setSelectedKey(null);
    },
    ask: setAsking,
    fail: (e) => setNotice(errorMessage(e, t)),
    hideTaggedFavorites: prefs?.hideTaggedFavorites ?? false,
  });

  const openMenu = (e: React.MouseEvent, items: MenuItem[]) => {
    e.preventDefault();
    setMenu({ x: e.clientX, y: e.clientY, items });
  };

  const openArticleMenu = async (e: React.MouseEvent, article: ArticleRow) => {
    e.preventDefault();
    const { clientX: x, clientY: y } = e;
    // Plusieurs articles sélectionnés : le menu agit sur tous ; sinon sur l'article cliqué.
    if (selectedKeys.length > 1 && selectedKeys.includes(article.key)) {
      setMenu({ x, y, items: articlesMenu(menuContext(), selectedKeys) });
      return;
    }
    if (!selectedKeys.includes(article.key)) {
      setSelectedKeys([article.key]);
      setCursorKey(article.key);
      anchorRef.current = article.key;
    }
    const detail = await api.article(article.key).catch(() => null);
    setMenu({ x, y, items: articleMenu(menuContext(), article, detail) });
  };

  // --- Sélection et clavier -------------------------------------------------------------------

  const openArticle = useCallback((key: string | null) => {
    setSelectedKey(key);
    setSelectedKeys(key ? [key] : []);
    setCursorKey(key);
    anchorRef.current = key;
  }, []);

  // Échap, ou clic dans une zone vide de la liste : plus aucun article sélectionné. La liste est
  // rechargée : avec « masquer les articles lus », l'article qu'on vient de lire (gardé à l'écran
  // tant qu'il était ouvert) disparaît, et on retrouve la vue vide si c'était le dernier.
  const deselect = useCallback(() => {
    setSelectedKey(null);
    setSelectedKeys([]);
    setCursorKey(null);
    anchorRef.current = null;
    setReloadTick((n) => n + 1);
  }, []);

  // Un changement de vue repart sans sélection.
  useEffect(() => {
    setSelectedKeys([]);
    setCursorKey(null);
    anchorRef.current = null;
  }, [selection]);

  // Clic sur une notification : l'article, ou la vue Non lus pour une notification groupée.
  useEffect(() => {
    let off: (() => void) | undefined;
    listen<string | null>("notification-open", (e) => {
      if (e.payload) {
        openArticle(e.payload);
      } else {
        setSelection({ kind: "unread" });
        setSelectedKey(null);
      }
    })
      .then((un) => (off = un))
      .catch(() => undefined);
    return () => off?.();
  }, [openArticle]);

  // Mises à jour : recherche automatique du cœur Rust (toutes les 24 h), et clic sur sa notification.
  useEffect(() => {
    const offs: Array<() => void> = [];
    let stopped = false;
    const bind = <T,>(name: string, action: (payload: T) => void) =>
      listen<T>(name, (e) => action(e.payload))
        .then((un) => (stopped ? un() : offs.push(un)))
        .catch(() => undefined);
    void bind<UpdateInfo | null>("update-checked", showUpdate);
    void bind<UpdateInfo>("update-open", (u) => {
      showUpdate(u);
      setUpdateOpen(true);
    });
    return () => {
      stopped = true;
      offs.forEach((off) => off());
    };
  }, [showUpdate]);

  const rangeKeys = (from: string, to: string): string[] => {
    const i = articles.findIndex((a) => a.key === from);
    const j = articles.findIndex((a) => a.key === to);
    if (i < 0 || j < 0) return [to];
    return articles.slice(Math.min(i, j), Math.max(i, j) + 1).map((a) => a.key);
  };

  const fullGrid = prefs?.articleLayout === "gridFull";

  const clickArticle = (article: ArticleRow, e: React.MouseEvent) => {
    const key = article.key;
    if (e.shiftKey && anchorRef.current) {
      setSelectedKeys(rangeKeys(anchorRef.current, key));
      setCursorKey(key);
      if (!fullGrid) setSelectedKey(key);
    } else if (e.metaKey || e.ctrlKey) {
      const on = !selectedKeys.includes(key);
      const next = on ? [...selectedKeys, key] : selectedKeys.filter((k) => k !== key);
      setSelectedKeys(next);
      setCursorKey(key);
      anchorRef.current = key;
      if (!fullGrid) setSelectedKey(on ? key : selectedKey === key ? (next[next.length - 1] ?? null) : selectedKey);
    } else {
      openArticle(key);
    }
  };

  // Déplace le curseur (j / k, flèches) ; avec `extend`, étend la sélection.
  const moveCursor = (delta: number, extend: boolean) => {
    if (articles.length === 0) return;
    const current = cursorKey ?? selectedKey;
    const index = current ? articles.findIndex((a) => a.key === current) : -1;
    const target = index < 0 ? (delta > 0 ? 0 : articles.length - 1) : Math.min(articles.length - 1, Math.max(0, index + delta));
    const key = articles[target].key;
    document.querySelector(`[data-article-key="${CSS.escape(key)}"]`)?.scrollIntoView({ block: "nearest" });
    if (extend) {
      const anchor = anchorRef.current ?? current ?? key;
      anchorRef.current = anchor;
      setSelectedKeys(rangeKeys(anchor, key));
      setCursorKey(key);
      if (!fullGrid) setSelectedKey(key);
    } else if (fullGrid && !selectedKey) {
      setSelectedKeys([key]);
      setCursorKey(key);
      anchorRef.current = key;
    } else {
      openArticle(key);
    }
  };

  // Articles visés par une action au clavier : la sélection, sinon l'article ouvert.
  const targetRows = (): ArticleRow[] => {
    const keys = selectedKeys.length > 0 ? selectedKeys : selectedKey ? [selectedKey] : [];
    return articles.filter((a) => keys.includes(a.key));
  };

  const toggleReadKeys = () => {
    const rows = targetRows();
    if (rows.length === 0) return;
    const allRead = rows.every((a) => a.isRead);
    api.setRead(rows.map((a) => a.key), !allRead).then(refresh).catch((e) => setNotice(errorMessage(e, t)));
  };

  const toggleStarKeys = () => {
    const rows = targetRows();
    if (rows.length === 0) return;
    const allStarred = rows.every((a) => a.isStarred);
    api.setStarred(rows.map((a) => a.key), !allStarred).then(refresh).catch((e) => setNotice(errorMessage(e, t)));
  };

  const openInBrowser = () => {
    const link = targetRows()[0]?.link;
    if (link) api.openUrl(link).catch((e) => setNotice(errorMessage(e, t)));
  };

  const spaceScroll = (up: boolean) => {
    const el = document.querySelector<HTMLElement>("[data-reader-scroll]");
    if (!el) {
      if (!up) moveCursor(1, false);
      return;
    }
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 4;
    if (!up && atBottom) moveCursor(1, false);
    else el.scrollBy({ top: (up ? -1 : 1) * el.clientHeight * 0.9, behavior: "smooth" });
  };

  const modalOpen =
    tour || showStats || showAbout || settings !== null || asking !== null || showAddFeed || updateOpen || menu !== null ||
    (swiftImport.available && !swiftImport.dismissed);

  // Raccourcis (comme Reeder). Les touches seules sont ignorées pendant la saisie dans un champ.
  const onKeyRef = useRef<(e: KeyboardEvent) => void>(() => undefined);
  onKeyRef.current = (e: KeyboardEvent) => {
    if (!prefs || modalOpen || e.isComposing) return;
    const typing = !!(e.target as HTMLElement | null)?.closest?.("input, textarea, select, [contenteditable='true']");
    const key = e.key.toLowerCase();
    const cmd = e.metaKey || e.ctrlKey;

    if (cmd) {
      // Lettre réelle (e.key) et non position de la touche : sur un clavier AZERTY, ⌘Q est la touche « A » du QWERTY
      if (key === "a" && !typing) {
        e.preventDefault();
        setSelectedKeys(articles.map((a) => a.key));
      } else if (e.code === "KeyN") {
        e.preventDefault();
        if (e.shiftKey) createFolder();
        else setShowAddFeed(true);
      } else if (e.code === "KeyR" && !e.shiftKey) {
        e.preventDefault();
        void refreshFeeds(true);
      } else if (e.code === "KeyK" && e.shiftKey) {
        e.preventDefault();
        void markAllRead();
      } else if (e.code === "KeyS" && e.altKey) {
        e.preventDefault();
        setShowStats(true);
      } else if (e.key === ",") {
        e.preventDefault();
        setSettings("appearance");
      } else if ((e.code === "KeyP" && !e.altKey) || (e.code === "KeyE" && e.altKey)) {
        e.preventDefault();
        if (selectedKey) api.printPage().catch(() => undefined);
      }
      return;
    }
    if (typing || e.altKey) return;

    const grid = prefs.articleLayout !== "list";
    const stop = () => e.preventDefault();
    switch (e.key) {
      case "Escape":
        if (selectedKey || selectedKeys.length > 0) {
          stop();
          deselect();
        }
        return;
      case "ArrowDown":
        if (!grid) { stop(); moveCursor(1, e.shiftKey); }
        return;
      case "ArrowUp":
        if (!grid) { stop(); moveCursor(-1, e.shiftKey); }
        return;
      case "ArrowRight":
        if (grid) { stop(); moveCursor(1, e.shiftKey); }
        return;
      case "ArrowLeft":
        if (grid) { stop(); moveCursor(-1, e.shiftKey); }
        return;
      case "Enter":
        if (fullGrid && cursorKey && !selectedKey) { stop(); openArticle(cursorKey); }
        return;
      case " ":
        stop();
        (document.activeElement as HTMLElement | null)?.blur?.();
        spaceScroll(e.shiftKey);
        return;
    }
    if (e.shiftKey) return;
    switch (key) {
      case "j": moveCursor(1, false); break;
      case "k": moveCursor(-1, false); break;
      case "m": toggleReadKeys(); break;
      case "s": toggleStarKeys(); break;
      case "b": openInBrowser(); break;
    }
  };
  // ⌘A vient du menu de macOS : texte d'un champ en cours de saisie, sinon tous les articles de la liste.
  const selectAllRef = useRef<() => void>(() => undefined);
  selectAllRef.current = () => {
    const field = document.activeElement as HTMLElement | null;
    if (field?.closest?.("input, textarea")) document.execCommand("selectAll");
    else if (!modalOpen) setSelectedKeys(articles.map((a) => a.key));
  };
  useEffect(() => {
    let off: (() => void) | undefined;
    listen("select-all", () => selectAllRef.current())
      .then((un) => (off = un))
      .catch(() => undefined);
    return () => off?.();
  }, []);
  // Éléments du menu de macOS : « À propos de Flux » ouvre la même fenêtre que les réglages
  useEffect(() => {
    const offs: Array<() => void> = [];
    let stopped = false;
    const bind = (name: string, action: () => void) =>
      listen(name, action)
        .then((un) => (stopped ? un() : offs.push(un)))
        .catch(() => undefined);
    void bind("menu-about", () => setShowAbout(true));
    void bind("menu-settings", () => setSettings("appearance"));
    return () => {
      stopped = true;
      offs.forEach((off) => off());
    };
  }, []);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKeyRef.current(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const createFolder = () =>
    setAsking({
      kind: "prompt",
      title: t("dialogs.newFolder"),
      placeholder: t("dialogs.folderName"),
      confirmLabel: t("dialogs.create"),
      onSubmit: (name) => {
        api.createFolder(name).then(refresh).catch((err) => setNotice(errorMessage(err, t)));
      },
    });

  // Largeurs des panneaux : aperçu pendant le glissement, enregistrées au relâchement.
  const [dragSidebar, setDragSidebar] = useState<number | null>(null);
  const [dragList, setDragList] = useState<number | null>(null);

  const updatePrefs = (patch: Partial<Prefs>) => {
    if (!prefs) return;
    const next = { ...prefs, ...patch };
    setPrefs(next);
    api.savePrefs(next).catch((e) => setNotice(errorMessage(e, t)));
  };

  // Doublons : -1 = désactivé, sinon sensibilité 0 (faible), 1 (normale) ou 2 (forte). Les groupes sont recalculés.
  const setDuplicates = async (level: number) => {
    if (!prefs) return;
    const next = {
      ...prefs,
      groupDuplicates: level >= 0,
      duplicateSensitivity: level >= 0 ? level : prefs.duplicateSensitivity,
    };
    setPrefs(next);
    try {
      await api.savePrefs(next);
      await api.regroupDuplicates();
      refresh();
    } catch (e) {
      setNotice(errorMessage(e, t));
    }
  };

  const importOpml = async () => {
    try {
      const path = await openFile({
        multiple: false,
        directory: false,
        filters: [{ name: "OPML", extensions: ["opml", "xml"] }],
      });
      if (typeof path !== "string") return;
      const result = await api.importOpml(path);
      setNotice(
        result.added === 0 && result.skipped === 0
          ? t("opml.none")
          : t("opml.imported", { added: result.added, skipped: result.skipped }),
      );
      await loadSidebar();
      if (result.added > 0) void refreshFeeds();
    } catch (e) {
      setNotice(errorMessage(e, t));
    }
  };

  const exportOpml = async () => {
    try {
      const path = await saveFile({ defaultPath: "Flux.opml", filters: [{ name: "OPML", extensions: ["opml"] }] });
      if (!path) return;
      await api.exportOpml(path);
      setNotice(t("opml.exported"));
    } catch (e) {
      setNotice(errorMessage(e, t));
    }
  };

  const openAppMenu = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMenu({
      x: rect.right - 230,
      y: rect.bottom + 6,
      items: [
        { label: t("settings.open"), icon: <Settings size={16} />, onClick: () => setSettings("appearance") },
        { label: t("settings.filters"), icon: <SlidersHorizontal size={16} />, onClick: () => setSettings("filters") },
        { label: t("stats.menu"), icon: <BarChart3 size={16} />, onClick: () => setShowStats(true) },
        "separator",
        ...(swiftImport.available
          ? [{ label: t("swiftImport.menu"), icon: <Download size={16} />, onClick: () => void importSwiftData() }]
          : []),
        { label: t("settings.importOpml"), icon: <Download size={16} />, onClick: () => void importOpml() },
        { label: t("settings.exportOpml"), icon: <Upload size={16} />, onClick: () => void exportOpml() },
        "separator",
        { label: t("onboarding.menu"), icon: <Compass size={16} />, onClick: () => setTour(true) },
        { label: t("update.check"), icon: <RefreshCw size={16} />, onClick: () => void checkUpdateNow(true) },
        {
          label: t("settings.about"),
          icon: <Info size={16} />,
          onClick: () => setShowAbout(true),
        },
      ],
    });
  };

  const select = (s: Selection) => {
    setSettings(null); // les réglages occupent la zone principale : choisir autre chose les ferme
    if (sameSelection(s, selection)) return;
    setSelection(s);
    setSelectedKey(null);
  };

  const importSwiftData = async () => {
    setSwiftImport({ available: false, dismissed: true });
    try {
      const report = await api.importSwift();
      await loadSettings();
      await loadSidebar();
      setSelectedKey(null);
      setReloadTick((n) => n + 1);
      let text = t("swiftImport.done", {
        articles: report.articles,
        feeds: report.feeds,
        folders: report.folders,
        tags: report.favoriteTags,
        rules: report.filterRules,
      });
      if (report.warnings.length > 0) text += " " + t("swiftImport.warnings", { count: report.warnings.length, list: report.warnings.map((w) => errorMessage(w, t)).join(" ; ") });
      setNotice(text);
    } catch (e) {
      setNotice(t("swiftImport.error", { message: errorMessage(e, t) }));
    }
  };

  /** `announce` : recherche demandée par un menu, le résultat s'affiche dans une fenêtre ; sinon, seule la barre latérale change. */
  const checkUpdateNow = async (announce = false) => {
    if (!updatesEnabled) {
      if (announce) setNotice(t("update.disabled"));
      return;
    }
    try {
      const u = await api.checkUpdate();
      showUpdate(u);
      if (u) {
        if (announce) setUpdateOpen(true);
      } else if (announce) setNotice(t("update.upToDate", { version: info?.version ?? "" }));
    } catch (e) {
      setNotice(t("update.error", { message: errorMessage(e, t) }));
    }
  };

  const installUpdate = async () => {
    setUpdateOpen(false);
    setNotice(t("update.installing"));
    try {
      await api.installUpdate(); // relance l'app en cas de succès
    } catch (e) {
      // « no-update » : plus de mise à jour entre-temps
      const message = String(e) === "no-update" ? t("update.none") : errorMessage(e, t);
      setNotice(t("update.error", { message }));
    }
  };

  // Première ouverture : la découverte de Flux, si on n'a encore aucun flux (sinon, rien à découvrir).
  const feedCount = sidebar ? sidebar.feeds.length + sidebar.folders.reduce((n, f) => n + f.feeds.length, 0) : null;
  const importOffered = swiftImport.available && !swiftImport.dismissed;
  useEffect(() => {
    if (!prefs || feedCount === null || prefs.onboardingSeen || importOffered) return;
    if (feedCount === 0) setTour(true);
    updatePrefs({ onboardingSeen: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefs?.onboardingSeen, feedCount, importOffered]);

  const dismissSwiftImport = () => {
    setSwiftImport((s) => ({ ...s, dismissed: true }));
    api.swiftImportDismiss().catch(() => undefined);
  };

  if (!prefs) return null;

  const title = (() => {
    switch (selection.kind) {
      case "home":
        return t("sidebar.home");
      case "all":
        return t("sidebar.allArticles");
      case "unread":
        return t("sidebar.unread");
      case "starred":
        return t("sidebar.favorites");
      case "history":
        return t("sidebar.history");
      case "folder":
        return sidebar?.folders.find((f) => f.uid === selection.uid)?.name ?? "";
      case "tag":
        return sidebar?.tags.find((tag) => tag.uid === selection.uid)?.name ?? "";
      case "smart":
        return sidebar?.smartFolders.find((f) => f.uid === selection.uid)?.name ?? "";
      case "feed": {
        const all = [...(sidebar?.feeds ?? []), ...(sidebar?.folders.flatMap((f) => f.feeds) ?? [])];
        return all.find((f) => f.url === selection.url)?.title ?? "";
      }
    }
  })();

  const sidebarWidth = dragSidebar ?? prefs.sidebarWidth;
  const listWidth = dragList ?? prefs.articleListWidth;

  const list = (
    <div
      className={styles.scroll}
      onClick={(e) => {
        // Clic dans une zone vide (pas sur un article) : désélectionne
        if (!(e.target as HTMLElement).closest("[data-article-key]") && (selectedKey || selectedKeys.length > 0)) deselect();
      }}
    >
      <ArticleList
        articles={articles}
        layout={prefs.articleLayout}
        selectedKeys={selectedKeys}
        summaryLines={prefs.summaryLines}
        onSelect={clickArticle}
        onMenu={(e, article) => void openArticleMenu(e, article)}
      />
    </div>
  );

  return (
    <div className={styles.app} style={{ ["--sidebar-width" as string]: `${sidebarWidth}px` }}>
      <Resizer
        value={sidebarWidth}
        min={180}
        max={420}
        left={`${sidebarWidth}px`}
        onPreview={setDragSidebar}
        onCommit={(v) => {
          updatePrefs({ sidebarWidth: v });
          setDragSidebar(null);
        }}
      />
      <Sidebar
        data={sidebar}
        selection={selection}
        onSelect={select}
        favoritesExpanded={prefs.favoritesExpanded}
        onToggleFavorites={() => updatePrefs({ favoritesExpanded: !prefs.favoritesExpanded })}
        version={info?.version ?? null}
        onStats={() => setShowStats(true)}
        onSettings={() => setSettings(settings ? null : "appearance")}
        updateVersion={update}
        upToDate={upToDate}
        onCheckUpdate={() => (update ? setUpdateOpen(true) : void checkUpdateNow())}
        onRevealData={() => void api.revealDataFolder().catch((err) => setNotice(errorMessage(err, t)))}
        refreshing={refreshing}
        onRefresh={() => void refreshFeeds(true)}
        onAddFeed={() => setShowAddFeed(true)}
        onAddFolder={createFolder}
        onFeedMenu={(e, feed) => openMenu(e, feedMenu(menuContext(), feed))}
        onFolderMenu={(e, folder) => openMenu(e, folderMenu(menuContext(), folder))}
        onTagMenu={(e, tag) => openMenu(e, tagMenu(menuContext(), tag))}
        onNewSmartFolder={() => setAsking({ kind: "smartFolder", uid: null })}
        onSmartFolderMenu={(e, folder) => openMenu(e, smartFolderMenu(menuContext(), folder))}
        onMoveFeed={(url, folderUid) => {
          api.moveFeed(url, folderUid).then(refresh).catch((err) => setNotice(errorMessage(err, t)));
        }}
        onToggleFolder={(uid, open) => {
          api.setFolderExpanded(uid, open).catch(() => undefined);
        }}
      />

      <main className={styles.main}>
        {settings ? (
            <SettingsScreen
              section={settings}
              prefs={prefs}
              onPrefs={updatePrefs}
              onTheme={(patch) => {
                applyTheme({ ...prefs, ...patch });
                updatePrefs(patch);
              }}
              onDuplicates={(level) => void setDuplicates(level)}
              folders={sidebar?.folders ?? []}
              smartFolders={sidebar?.smartFolders ?? []}
              feeds={[...(sidebar?.feeds ?? []), ...(sidebar?.folders.flatMap((f) => f.feeds) ?? [])].sort((a, b) =>
                a.title.localeCompare(b.title),
              )}
              onChanged={refresh}
              onClose={() => setSettings(null)}
            />
        ) : (
        <>
        <Toolbar
          title={title}
          search={search}
          onSearch={(s) => {
            setSearch(s);
            // Chercher depuis l'accueil, c'est chercher dans tous les articles
            if (s && selection.kind === "home") select({ kind: "all" });
          }}
          searchInTitle={prefs.searchInTitle}
          searchInBody={prefs.searchInBody}
          onSearchScope={(searchInTitle, searchInBody) => updatePrefs({ searchInTitle, searchInBody })}
          layout={prefs.articleLayout}
          onLayout={(articleLayout) => updatePrefs({ articleLayout })}
          hideRead={hideRead}
          canHideRead={canHideRead}
          onToggleHideRead={() => updatePrefs({ hideRead: !prefs.hideRead })}
          onMarkAllRead={markAllRead}
          onMenu={openAppMenu}
          offline={!online}
        />

        {selection.kind === "home" ? (
          selectedKey ? (
            <Reader
              articleKey={selectedKey}
              prefs={prefs}
              onPrefs={updatePrefs}
              onOpenArticle={openArticle}
              tags={sidebar?.tags ?? []}
              onChanged={refresh}
              onClose={() => setSelectedKey(null)}
            />
          ) : (
            <div className={styles.scroll}>
              <HomeView
                sidebar={sidebar}
                reloadTick={reloadTick}
                onOpen={openArticle}
                onSelect={select}
                onMenu={(e, article) => void openArticleMenu(e, article)}
              />
            </div>
          )
        ) : prefs.articleLayout !== "gridFull" ? (
          <div className={styles.split}>
            <div className={styles.listColumn} data-noprint style={{ width: listWidth }}>
              {list}
            </div>
            <Resizer
              value={listWidth}
              min={280}
              max={700}
              left={`${listWidth}px`}
              onPreview={setDragList}
              onCommit={(v) => {
                updatePrefs({ articleListWidth: v });
                setDragList(null);
              }}
            />
            <section className={styles.detail}>
              {selectedKey ? (
                <Reader
                  articleKey={selectedKey}
                  prefs={prefs}
                  onPrefs={updatePrefs}
                  onOpenArticle={openArticle}
                  tags={sidebar?.tags ?? []}
                  onChanged={refresh}
                />
              ) : (
                <p className={styles.placeholder}>{t("detail.select")}</p>
              )}
            </section>
          </div>
        ) : selectedKey ? (
          <Reader
            articleKey={selectedKey}
            prefs={prefs}
            onPrefs={updatePrefs}
            onOpenArticle={openArticle}
            tags={sidebar?.tags ?? []}
            onChanged={refresh}
            onClose={() => setSelectedKey(null)}
          />
        ) : (
          list
        )}
        </>
        )}
      </main>
      {showStats && <StatsDialog onClose={() => setShowStats(false)} />}
      {showAbout && <AboutDialog version={info?.version ?? null} onClose={() => setShowAbout(false)} />}
      {tour && (
        <Onboarding
          onClose={() => setTour(false)}
          onOpenSync={() => {
            setTour(false);
            setSettings("sync");
          }}
        />
      )}
      {update && updateOpen && (
        <ConfirmDialog
          title={t("update.title")}
          message={t("update.message", { version: update, current: info?.version ?? "?" })}
          confirmLabel={t("update.install")}
          cancelLabel={t("update.later")}
          onConfirm={() => void installUpdate()}
          onClose={() => setUpdateOpen(false)}
        >
          <UpdateNotes notes={updateNotes} lang={i18n.language} title={t("update.notes")} />
        </ConfirmDialog>
      )}
      {swiftImport.available && !swiftImport.dismissed && (
        <ConfirmDialog
          title={t("swiftImport.title")}
          message={t("swiftImport.message")}
          confirmLabel={t("swiftImport.confirm")}
          onConfirm={() => void importSwiftData()}
          onClose={dismissSwiftImport}
        />
      )}
      <Toaster />
      {menu && <ContextMenu x={menu.x} y={menu.y} items={menu.items} onClose={() => setMenu(null)} />}
      {asking?.kind === "prompt" && (
        <PromptDialog
          title={asking.title}
          initial={asking.initial}
          placeholder={asking.placeholder}
          confirmLabel={asking.confirmLabel}
          allowEmpty={asking.allowEmpty}
          onSubmit={(value) => {
            setAsking(null);
            asking.onSubmit(value);
          }}
          onClose={() => setAsking(null)}
        />
      )}
      {asking?.kind === "confirm" && (
        <ConfirmDialog
          title={asking.title}
          message={asking.message}
          confirmLabel={asking.confirmLabel}
          onConfirm={asking.onConfirm}
          onClose={() => setAsking(null)}
        />
      )}
      {asking?.kind === "info" && <InfoDialog title={asking.title} message={asking.message} onClose={() => setAsking(null)} />}
      {asking?.kind === "folderStyle" && (
        <FolderStyleDialog
          name={asking.folder.name}
          symbol={asking.folder.symbol}
          colorName={asking.folder.colorName}
          onSubmit={(symbol, color) => {
            setAsking(null);
            asking.onSubmit(symbol, color);
          }}
          onClose={() => setAsking(null)}
        />
      )}
      {asking?.kind === "smartFolder" && (
        <SmartFolderDialog
          uid={asking.uid}
          onSaved={(uid, created) => {
            setAsking(null);
            refresh();
            if (created) select({ kind: "smart", uid });
          }}
          onClose={() => setAsking(null)}
        />
      )}
      {showAddFeed && (
        <AddFeedDialog
          folders={sidebar?.folders ?? []}
          initialFolderUid={selection.kind === "folder" ? selection.uid : null}
          onClose={() => setShowAddFeed(false)}
          onAdded={(feedUrl) => {
            setShowAddFeed(false);
            refresh();
            select({ kind: "feed", url: feedUrl });
          }}
        />
      )}
    </div>
  );
}
