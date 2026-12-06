import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Check } from "lucide-react";
import { emit, listen } from "@tauri-apps/api/event";
import { getCurrentWindow, LogicalSize } from "@tauri-apps/api/window";
import { api, type ArticleRow } from "../api";
import { formatPublished } from "../format";
import i18n, { initialLang } from "../i18n";
import { applyTheme, initialTheme } from "../theme";
import ContextMenu, { type MenuItem } from "./ContextMenu";
import Thumb from "./Thumb";
import styles from "./TrayPopup.module.css";

/** Nombre d'articles montrés : assez pour voir ce qui vient d'arriver, sans faire une fenêtre trop haute. */
const COUNT = 5;
/** Largeur de la fenêtre (voir `WIDTH` dans `src-tauri/src/tray_popup.rs`). */
const WIDTH = 340;

/**
 * Petite fenêtre ouverte par un clic sur l'icône de la barre des menus : les derniers articles
 * non lus (tous flux confondus). Un clic sur un article l'ouvre dans Flux ; un clic droit propose
 * de le marquer comme lu, sans ouvrir la fenêtre de Flux.
 */
export default function TrayPopup() {
  const { t } = useTranslation();
  const [articles, setArticles] = useState<ArticleRow[] | null>(null);
  const [version, setVersion] = useState(0);
  const [menu, setMenu] = useState<{ x: number; y: number; items: MenuItem[] } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const heightRef = useRef(0);

  const load = useCallback(() => {
    // Le thème et la langue ont pu changer dans la fenêtre principale depuis la dernière ouverture
    applyTheme(initialTheme());
    const lang = initialLang();
    if (i18n.language !== lang) void i18n.changeLanguage(lang);
    api
      .articles({
        selection: { kind: "all" },
        search: "",
        searchTitle: true,
        searchBody: true,
        hideRead: true, // seulement les non lus
        hideTaggedFavorites: false,
        sticky: [],
        limit: COUNT,
      })
      .then(setArticles)
      .catch(() => setArticles([]))
      .finally(() => setVersion((v) => v + 1));
  }, []);

  useEffect(() => {
    load();
    const offs: (() => void)[] = [];
    // Rouverte depuis l'icône, ou nouveaux articles pendant qu'elle est ouverte
    for (const name of ["tray-shown", "feeds-refreshed"]) {
      listen(name, load)
        .then((off) => offs.push(off))
        .catch(() => undefined);
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") void api.trayHide();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      offs.forEach((off) => off());
      window.removeEventListener("keydown", onKey);
    };
  }, [load]);

  // Après chaque chargement : hauteur ajustée au contenu, puis la fenêtre est placée et affichée.
  useLayoutEffect(() => {
    if (articles === null || !rootRef.current) return;
    const height = Math.ceil(rootRef.current.getBoundingClientRect().height);
    const resize =
      height !== heightRef.current
        ? getCurrentWindow().setSize(new LogicalSize(WIDTH, height))
        : Promise.resolve();
    heightRef.current = height;
    resize.catch(() => undefined).finally(() => void api.trayReady());
  }, [articles, version]);

  const lang = i18n.language;

  const openMenu = (e: React.MouseEvent, article: ArticleRow) => {
    e.preventDefault();
    setMenu({
      x: e.clientX,
      y: e.clientY,
      items: [
        {
          label: t("tray.markRead"),
          icon: <Check size={16} />,
          onClick: () => {
            api
              .setRead([article.key], true)
              .then(() => {
                load(); // l'article quitte la liste, un autre non lu prend sa place
                void emit("articles-changed"); // la fenêtre principale met à jour sa liste et ses compteurs
              })
              .catch(() => undefined);
          },
        },
      ],
    });
  };

  return (
    <div className={styles.popup} ref={rootRef}>
      <header className={styles.header}>{t("tray.latest")}</header>
      {articles && articles.length === 0 && <p className={styles.empty}>{t("tray.empty")}</p>}
      <ul className={styles.list}>
        {articles?.map((a) => (
          <li key={a.key}>
            <button
              className={`${styles.row} ${a.isRead ? styles.read : ""}`}
              onClick={() => void api.trayOpen(a.key)}
              onContextMenu={(e) => openMenu(e, a)}
            >
              <Thumb thumb={a.thumb} className={styles.thumb} />
              <span className={styles.text}>
                <span className={styles.title}>{a.title}</span>
                <span className={styles.meta}>
                  {!a.isRead && <span className={styles.dot} aria-label={t("tray.unread")} />}
                  <span className={styles.source}>{a.source}</span>
                  <span className={styles.date}>· {formatPublished(a.published, lang)}</span>
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <footer className={styles.footer}>
        <button className={styles.open} onClick={() => void api.trayOpen(null)}>
          {t("tray.open")}
        </button>
      </footer>
      {menu && <ContextMenu x={menu.x} y={menu.y} items={menu.items} onClose={() => setMenu(null)} />}
    </div>
  );
}
