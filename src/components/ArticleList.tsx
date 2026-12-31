import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Layers, Star } from "lucide-react";
import type { ArticleLayout, ArticleRow } from "../api";
import { formatPublished } from "../format";
import Thumb from "./Thumb";
import styles from "./ArticleList.module.css";

interface Props {
  articles: ArticleRow[];
  layout: ArticleLayout;
  /** Articles sélectionnés (un seul, ou plusieurs avec ⌘ / ⇧). */
  selectedKeys: string[];
  /** Lignes du début de l'article sous le titre (0 : aucune). */
  summaryLines: number;
  /** En liste, sur l'accueil : cartes de même hauteur, en colonnes (variables CSS `--columns` et `--card-height`). */
  columns?: boolean;
  /** Avec `columns` : premier élément de la grille. */
  lead?: ReactNode;
  onSelect: (article: ArticleRow, e: React.MouseEvent) => void;
  onMenu: (e: React.MouseEvent, article: ArticleRow) => void;
}

export default function ArticleList({ articles, layout, selectedKeys, summaryLines, columns, lead, onSelect, onMenu }: Props) {
  const { t, i18n } = useTranslation();

  if (articles.length === 0 && !lead) {
    return <p className={styles.empty}>{t("list.noResults")}</p>;
  }

  const chosen = new Set(selectedKeys);
  const grid = layout !== "list";

  if (grid) {
    // Vignettes : miniature + titre seulement (comme l'app Swift), colonnes selon la largeur.
    return (
      <div className={styles.grid}>
        {articles.map((a) => (
          <button
            key={a.key}
            className={`${styles.card} ${chosen.has(a.key) ? styles.selected : ""} ${a.isRead ? styles.read : ""}`}
            onClick={(e) => onSelect(a, e)}
            data-article-key={a.key}
            onContextMenu={(e) => onMenu(e, a)}
            title={a.source}
          >
            <div className={styles.cardMedia}>
              <Thumb thumb={a.thumb} className={styles.cardThumb} />
              {a.otherSources > 0 && (
                <span className={styles.cardBadge} title={t("list.otherSources", { count: a.otherSources })}>
                  <Layers size={11} />+{a.otherSources}
                </span>
              )}
              {a.isStarred && <Star size={12} fill="currentColor" className={styles.cardStar} />}
            </div>
            <div className={styles.cardTitleRow}>
              {!a.isRead && <span className={styles.dot} />}
              <span className={styles.cardTitle}>{a.title}</span>
            </div>
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className={columns ? styles.columns : styles.list}>
      {lead}
      {articles.map((a) => {
        const selected = chosen.has(a.key);
        return (
          <button
            key={a.key}
            className={`${styles.item} ${selected ? styles.selected : ""} ${a.isRead ? styles.read : ""}`}
            onClick={(e) => onSelect(a, e)}
            data-article-key={a.key}
            onContextMenu={(e) => onMenu(e, a)}
          >
            <Thumb thumb={a.thumb} className={styles.itemThumb} />
            <div className={styles.body}>
              <div className={styles.meta}>
                <span className={styles.source}>{a.source}</span>
                <span>{formatPublished(a.published, i18n.language)}</span>
                {a.readingMinutes > 0 && <span>{t("list.readingMinutes", { count: a.readingMinutes })}</span>}
                {a.otherSources > 0 && (
                  <span className={styles.badge} title={t("list.otherSources", { count: a.otherSources })}>
                    <Layers size={11} />+{a.otherSources}
                  </span>
                )}
                {a.isStarred && <Star size={12} className={styles.star} />}
              </div>
              <div className={styles.title}>{a.title}</div>
              {summaryLines > 0 && a.summary && (
                <div className={styles.summary} style={{ WebkitLineClamp: summaryLines }}>
                  {a.summary}
                </div>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
