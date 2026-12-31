/** Disposition de l'accueil : remplir la fenêtre sans la faire défiler, quelles que soient les sections présentes.
 *  Les hauteurs ci-dessous (en pixels) sont celles que `HomeView.module.css` applique. */

const GAP = 8;
/** Carte d'un non lu : titre sur deux lignes et une ligne de résumé ; plus haute, elle montre plus de résumé. */
const CARD_MIN = 102;
const CARD_MAX = 220;
const LINE = 18.2;
const COLUMN_MIN = 420;
const MAX_COLUMNS = 3;
/** Vignette d'un sujet, sans son image ; en dessous de cette largeur, les sujets passent en lignes. */
const VIGNETTE_TEXT = 98;
const VIGNETTE_MIN = 165;
/** Petit article (dossier intelligent, sujet en ligne), titre et bords d'un dossier, espace entre deux dossiers. */
const BRIEF = 74;
const FOLDER = 42;
const FOLDER_GAP = 12;

/** Du plus confortable au plus serré : lignes par dossier intelligent, hauteur de l'image des vignettes. */
const OPTIONS = [
  { lines: 3, image: 130 },
  { lines: 2, image: 130 },
  { lines: 2, image: 90 },
  { lines: 1, image: 90 },
];

export interface HomeContent {
  topics: number;
  recent: number;
  /** Nombre d'articles de chaque dossier intelligent. */
  folders: number[];
}

export interface HomeLayout {
  /** Colonnes des non lus. */
  columns: number;
  /** Sujets : dans la première colonne des non lus, en rangée de vignettes, ou en lignes compactes. */
  topics: "lead" | "row" | "compact";
  topicColumns: number;
  topicImage: number;
  /** Non lus affichés, hauteur de leurs cartes et lignes de résumé. */
  recent: number;
  cardHeight: number;
  summaryLines: number;
  /** Dossiers intelligents côte à côte, colonnes d'articles dans chacun, et articles montrés par dossier. */
  folderColumns: number;
  briefColumns: number;
  briefs: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** `height` : place disponible pour les articles, titres de section et marges déjà déduits. */
export function fitHome(width: number, height: number, content: HomeContent): HomeLayout {
  const columns = clamp(Math.floor((width + GAP) / (COLUMN_MIN + GAP)), 1, MAX_COLUMNS);
  const { topics: count, recent, folders } = content;

  // Un ou deux sujets ne remplissent pas une rangée : ils prennent la place de deux non lus
  const topics = columns > 1 && count <= 2 ? "lead" : width / count >= VIGNETTE_MIN && columns > 1 ? "row" : "compact";
  const lead = topics === "lead" && count > 0;
  const topicColumns = topics === "compact" ? Math.min(count, columns === 1 ? 2 : 3) : count;
  const topicsHeight = (image: number) =>
    count === 0 || lead ? 0 : topics === "row" ? image + VIGNETTE_TEXT : Math.ceil(count / topicColumns) * BRIEF + 1;

  // Un dossier seul prend toute la largeur : ses articles se rangent côte à côte
  const folderColumns = Math.max(1, Math.min(folders.length, columns === 1 ? 2 : 3));
  const briefColumns = folders.length > 1 ? 1 : columns === 1 ? 2 : 3;
  const linesNeeded = Math.max(0, ...folders.map((n) => Math.ceil(n / briefColumns)));
  const folderRows = Math.ceil(folders.length / folderColumns);
  const foldersHeight = (lines: number) =>
    folderRows === 0 ? 0 : folderRows * (FOLDER + lines * BRIEF) + (folderRows - 1) * FOLDER_GAP;

  const cells = recent + (lead ? 2 : 0);
  const rowsNeeded = lead ? Math.max(2, Math.ceil(cells / columns)) : Math.ceil(cells / columns);
  const wanted = Math.min(rowsNeeded, columns === 1 ? 3 : 2);
  const tries = OPTIONS.map(({ lines, image }) => {
    const used = Math.min(lines, linesNeeded);
    const left = height - topicsHeight(image) - foldersHeight(used);
    return { image, lines: used, left, rows: Math.floor((left + GAP) / (CARD_MIN + GAP)) };
  });
  const best = tries.find((x) => x.rows >= wanted) ?? tries[tries.length - 1];

  // Fenêtre vraiment trop petite : une rangée au moins, et la page défile
  const rows = clamp(best.rows, Math.min(rowsNeeded, lead ? 2 : 1), rowsNeeded);
  const cardHeight = rows > 0 ? clamp(Math.floor((best.left - (rows - 1) * GAP) / rows), CARD_MIN, CARD_MAX) : CARD_MIN;
  return {
    columns,
    topics,
    topicColumns,
    topicImage: best.image,
    recent: Math.min(recent, Math.max(0, rows * columns - (lead ? 2 : 0))),
    cardHeight,
    summaryLines: 1 + Math.floor((cardHeight - CARD_MIN) / LINE),
    folderColumns,
    briefColumns,
    briefs: best.lines * briefColumns,
  };
}
