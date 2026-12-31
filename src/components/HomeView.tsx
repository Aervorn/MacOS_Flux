import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, ChevronRight, Flame, Inbox, Layers, Sparkles, Star } from "lucide-react";
import { api, type ArticleRow, type ListQuery, type Selection, type Sidebar } from "../api";
import { formatPublished } from "../format";
import { fitHome, type HomeLayout } from "../home";
import ArticleList from "./ArticleList";
import Thumb from "./Thumb";
import styles from "./HomeView.module.css";

/** Sujets repris par plusieurs sources : sur cette période, et au plus ce nombre. */
const TOPIC_WINDOW = 48 * 3600;
const MAX_TOPICS = 6;
/** Non lus récents : sur cette période. S'ils ne remplissent pas la page, de plus anciens les suivent et le titre change. */
const RECENT_WINDOW = 24 * 3600;
/** Au plus, pour un dossier intelligent seul et pour chacun s'il y en a plusieurs. `fitHome` en montre moins si la place manque. */
const SINGLE_FOLDER = 6;
const PER_SMART_FOLDER = 3;

const query = (selection: Selection, hideRead: boolean): ListQuery => ({
  selection,
  search: "",
  searchTitle: true,
  searchBody: true,
  hideRead,
  hideTaggedFavorites: false,
  sticky: [],
});

interface Data {
  topics: ArticleRow[];
  /** Tous les non lus hors sujets, du plus récent au plus ancien. */
  recent: ArticleRow[];
  /** Avant cette date (en secondes), un non lu n'est plus « des dernières 24 heures ». */
  recentSince: number;
  smart: { uid: string; name: string; unread: number; articles: ArticleRow[] }[];
  today: number | null;
}

interface Props {
  sidebar: Sidebar | null;
  /** Change à chaque actualisation ou action : la page se recharge. */
  reloadTick: number;
  onOpen: (key: string) => void;
  onSelect: (s: Selection) => void;
  onMenu: (e: React.MouseEvent, article: ArticleRow) => void;
}

/** Accueil : un briefing de ce qui s'est passé, sans rien à configurer. */
export default function HomeView({ sidebar, reloadTick, onOpen, onSelect, onMenu }: Props) {
  const { t, i18n } = useTranslation();
  const [data, setData] = useState<Data | null>(null);
  const smartFolders = sidebar?.smartFolders ?? [];
  const smartKey = smartFolders.map((f) => `${f.uid}:${f.unread}`).join(",");

  useEffect(() => {
    let cancelled = false;
    const now = Date.now() / 1000;
    (async () => {
      const all = await api.articles(query({ kind: "all" }, false));
      const topics = all
        .filter((a) => a.otherSources > 0 && a.published >= now - TOPIC_WINDOW)
        .sort((a, b) => b.otherSources - a.otherSources || b.published - a.published)
        .slice(0, MAX_TOPICS);
      const inTopics = new Set(topics.map((a) => a.key));
      const withUnread = smartFolders.filter((f) => f.unread > 0);
      const perFolder = withUnread.length === 1 ? SINGLE_FOLDER : PER_SMART_FOLDER;
      const smart = await Promise.all(
        withUnread.map(async (f) => ({
          uid: f.uid,
          name: f.name,
          unread: f.unread,
          articles: (await api.articles(query({ kind: "smart", uid: f.uid }, true))).slice(0, perFolder),
        })),
      );
      const recent = all.filter((a) => !a.isRead && !inTopics.has(a.key));
      const today = await api
        .readingStats(1)
        .then((s) => s.receivedCount)
        .catch(() => null);
      if (!cancelled) setData({ topics, recent, recentSince: now - RECENT_WINDOW, smart, today });
    })().catch(() => {
      if (!cancelled) setData({ topics: [], recent: [], recentSince: 0, smart: [], today: null });
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadTick, smartKey]);

  const feeds = [...(sidebar?.feeds ?? []), ...(sidebar?.folders.flatMap((f) => f.feeds) ?? [])];
  const errors = feeds.filter((f) => f.error).length;
  const date = new Date().toLocaleDateString(i18n.language, { weekday: "long", day: "numeric", month: "long" });
  const open = (a: ArticleRow) => onOpen(a.key);

  const unread = sidebar?.unread ?? 0;

  // Place disponible : la hauteur de la zone qui défile, moins ce qui ne varie pas (date, titres, marges)
  const page = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<HomeLayout>(() => fitHome(0, 0, { topics: 0, recent: 0, folders: [] }));
  useLayoutEffect(() => {
    const home = page.current;
    const scroller = home?.parentElement;
    if (!home || !scroller || !data) return;
    const fit = () => {
      const blocks = [...home.querySelectorAll<HTMLElement>("[data-fit]")];
      const fixed = home.offsetHeight - blocks.reduce((sum, b) => sum + b.offsetHeight, 0);
      const padding = parseFloat(getComputedStyle(home).paddingLeft) || 0;
      const next = fitHome(home.clientWidth - 2 * padding, scroller.clientHeight - fixed, {
        topics: data.topics.length,
        recent: data.recent.length,
        folders: data.smart.map((f) => f.articles.length),
      });
      setLayout((current) => (JSON.stringify(current) === JSON.stringify(next) ? current : next));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(scroller);
    observer.observe(home); // la date passe sur deux lignes, une section apparaît…
    return () => observer.disconnect();
  }, [data]);

  const recent = data?.recent.slice(0, layout.recent) ?? [];
  // Il reste des non lus que l'accueil ne montre pas
  const hidden = data ? unread - recent.length - data.topics.filter((a) => !a.isRead).length > 0 : false;
  const older = data !== null && recent.some((a) => a.published < data.recentSince);
  const nothing = data !== null && unread === 0 && data.topics.length + data.recent.length + data.smart.length === 0;

  const title = (icon: React.ReactNode, text: string, aside?: React.ReactNode) => (
    <header className={styles.sectionHeader}>
      {icon}
      <h2>{text}</h2>
      {aside}
    </header>
  );

  /** Petit article : miniature, source, date et titre. Un sujet du moment y ajoute le nombre d'autres sources. */
  const brief = (a: ArticleRow, className: string) => (
    <button
      key={a.key}
      type="button"
      className={`${className} ${a.isRead ? styles.read : ""}`}
      data-article-key={a.key}
      onClick={() => open(a)}
      onContextMenu={(e) => onMenu(e, a)}
    >
      <Thumb thumb={a.thumb} className={styles.thumb} />
      <span className={styles.briefBody}>
        <span className={styles.meta}>
          <span className={styles.source}>{a.source}</span>
          <span className={styles.published}>{formatPublished(a.published, i18n.language)}</span>
          {a.otherSources > 0 && (
            <span className={styles.badge} title={t("list.otherSources", { count: a.otherSources })}>
              <Layers size={11} />+{a.otherSources}
            </span>
          )}
          {a.isStarred && <Star size={12} fill="currentColor" className={styles.star} />}
        </span>
        <span className={styles.title}>{a.title}</span>
      </span>
    </button>
  );

  const topics = data?.topics ?? [];
  const lead = topics.length > 0 && layout.topics === "lead";
  const topicsBlock = (
    <div
      className={layout.topics === "compact" ? styles.topicLines : `${styles.topics} ${lead ? styles.lead : ""}`}
      style={{ "--topic-columns": layout.topicColumns, "--topic-image": `${layout.topicImage}px` } as React.CSSProperties}
      data-fit={lead ? undefined : ""}
    >
      {topics.map((a) => brief(a, layout.topics === "compact" ? styles.row : styles.topic))}
    </div>
  );
  const topicsTitle = title(<Flame size={16} />, t("home.topics"), <span className={styles.help}>{t("home.topicsHelp")}</span>);
  const recentTitle = title(
    <Inbox size={16} />,
    t(older ? "home.latest" : "home.recent"),
    hidden && (
      <button type="button" className={`${styles.link} ${styles.seeAll}`} onClick={() => onSelect({ kind: "unread" })}>
        {t("home.seeUnread", { count: unread })}
        <ChevronRight size={13} />
      </button>
    ),
  );

  return (
    <div
      className={styles.home}
      ref={page}
      style={{ "--columns": layout.columns, "--card-height": `${layout.cardHeight}px` } as React.CSSProperties}
    >
      <div className={styles.hero}>
        <h1 className={styles.date}>{date}</h1>
        <p className={styles.facts}>
          {data?.today != null && <span>{t("home.today", { count: data.today })}</span>}
          <button type="button" className={styles.link} onClick={() => onSelect({ kind: "unread" })}>
            {t("home.unread", { count: unread })}
          </button>
          {errors > 0 && (
            <span className={styles.errors}>
              <AlertTriangle size={13} />
              {t("home.errors", { count: errors })}
            </span>
          )}
        </p>
      </div>

      {nothing && <p className={styles.nothing}>{t("home.noRecent")}</p>}

      {topics.length > 0 && !lead && (
        <section className={styles.section}>
          {topicsTitle}
          {topicsBlock}
        </section>
      )}

      {data !== null && (lead || data.recent.length > 0) && (
        <section className={styles.section}>
          {/* Un ou deux sujets : à gauche des non lus, dans la même grille */}
          <div className={lead ? styles.titles : undefined}>
            {lead && topicsTitle}
            {data.recent.length > 0 && <div className={styles.recentTitle}>{recentTitle}</div>}
          </div>
          <div data-fit="">
            <ArticleList
              articles={recent}
              layout="list"
              columns
              lead={lead && topicsBlock}
              selectedKeys={[]}
              summaryLines={layout.summaryLines}
              onSelect={open}
              onMenu={onMenu}
            />
          </div>
        </section>
      )}

      {data !== null && data.smart.length > 0 && (
        <section className={styles.section}>
          {title(<Sparkles size={16} />, t("home.smartFolders"))}
          <div
            className={styles.smartGrid}
            style={{ "--folder-columns": layout.folderColumns, "--brief-columns": layout.briefColumns } as React.CSSProperties}
            data-fit=""
          >
            {data.smart.map((f) => (
              <div key={f.uid} className={styles.smartCard}>
                <button type="button" className={styles.smartTitle} onClick={() => onSelect({ kind: "smart", uid: f.uid })}>
                  <span>{f.name}</span>
                  <span className={styles.count}>{f.unread}</span>
                  <ChevronRight size={14} />
                </button>
                <div className={styles.briefs}>{f.articles.slice(0, layout.briefs).map((a) => brief(a, styles.row))}</div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
