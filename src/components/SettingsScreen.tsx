import { useEffect, useRef, useState } from "react";
import { api, type AiStatus } from "../api";
import { useTranslation } from "react-i18next";
import { UpdateSettings } from "aervorn-ui";
import { Archive, Bell, BookOpen, Cloud, Palette, Rss, SlidersHorizontal } from "lucide-react";
import type { Prefs, SidebarFeed, SidebarFolder, SidebarSmartFolder } from "../api";
import { LANG_CHOICES, langChoice, setLang, type LangChoice } from "../i18n";
import type { ThemeChoice } from "../theme";
import AppearanceThemes from "./AppearanceThemes";
import NotificationSettings from "./NotificationSettings";
import { ARTICLE_FONTS, UI_FONTS } from "../fonts";
import { updater } from "../updater";
import FiltersPanel from "./FiltersPanel";
import BackupSection from "./BackupSection";
import SyncSection from "./SyncSection";
import ArchiveSettings from "./ArchiveSettings";
import OfflineSettings from "./OfflineSettings";
import Segmented from "./Segmented";
import Select from "./Select";
import styles from "./SettingsControls.module.css";
import screen from "./SettingsScreen.module.css";

export type Section = "appearance" | "reading" | "feeds" | "notifications" | "filters" | "sync" | "backup";

const SECTIONS: { id: Section; icon: React.ReactNode; labelKey: string; tint: string }[] = [
  { id: "appearance", icon: <Palette size={17} />, labelKey: "settings.sectionAppearance", tint: "var(--settings-blue)" },
  { id: "reading", icon: <BookOpen size={17} />, labelKey: "settings.sectionReading", tint: "var(--settings-purple)" },
  { id: "feeds", icon: <Rss size={17} />, labelKey: "settings.sectionFeeds", tint: "var(--settings-green)" },
  { id: "notifications", icon: <Bell size={17} />, labelKey: "settings.sectionNotifications", tint: "var(--settings-blue)" },
  { id: "filters", icon: <SlidersHorizontal size={17} />, labelKey: "settings.sectionFilters", tint: "var(--settings-purple)" },
  { id: "sync", icon: <Cloud size={17} />, labelKey: "settings.sectionSync", tint: "var(--settings-green)" },
  { id: "backup", icon: <Archive size={17} />, labelKey: "settings.sectionBackup", tint: "var(--settings-blue)" },
];

/** Colonnes de cartes, choisies pour avoir des hauteurs proches ; à petite largeur, elles passent l'une sous l'autre dans cet ordre. */
const COLUMNS: Section[][] = [["appearance", "reading"], ["feeds"], ["filters", "notifications"], ["backup", "sync"]];

/** Colonne qui se termine par le panneau des mises à jour : la plus courte (« Flux »), choisie une fois pour toutes.
 *  Celle des sauvegardes ne l'est que tant qu'il y en a peu : sa liste s'allonge avec elles. */
const UPDATES_COLUMN = 1;

const MIN_FONT = 13;
const MAX_FONT = 28;

/** Valeurs proposées, plus la valeur actuelle si elle n'y figure pas (réglage importé). */
const withCurrent = (values: number[], current: number) => (values.includes(current) ? values : [...values, current].sort((a, b) => a - b));

interface Props {
  /** Section à montrer en premier : l'écran défile jusqu'à sa carte. */
  section: Section;
  prefs: Prefs;
  onPrefs: (patch: Partial<Prefs>) => void;
  onTheme: (patch: Partial<ThemeChoice>) => void;
  onDuplicates: (level: number) => void;
  feeds: SidebarFeed[];
  folders: SidebarFolder[];
  smartFolders: SidebarSmartFolder[];
  /** Recharge compteurs et liste (après un changement de filtres). */
  onChanged: () => void;
  onClose: () => void;
}

export default function SettingsScreen({ section, prefs, onPrefs, onTheme, onDuplicates, feeds, folders, smartFolders, onChanged, onClose }: Props) {
  const { t } = useTranslation();
  const [language, setLanguage] = useState<LangChoice>(langChoice);
  const [filtersEditing, setFiltersEditing] = useState(false);
  const [ai, setAi] = useState<AiStatus>("unsupported");
  useEffect(() => {
    api.aiStatus().then(setAi).catch(() => undefined);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Dans les filtres, Échap ferme d'abord le formulaire ou la confirmation.
      if (e.key === "Escape" && !filtersEditing) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, filtersEditing]);

  const cards = useRef<Record<string, HTMLElement | null>>({});
  useEffect(() => {
    cards.current[section]?.scrollIntoView({ block: "start" });
  }, [section]);

  const segmented = <T extends string | number>(value: T, options: { value: T; label: string }[], onPick: (v: T) => void) => (
    <Segmented value={value} options={options} onPick={onPick} />
  );

  const select = (value: number, options: { value: number; label: string }[], onPick: (v: number) => void) => (
    <Select value={value} options={options} onChange={onPick} />
  );

  const row = (label: string, control: React.ReactNode, help?: string) => (
    <div className={styles.row}>
      <span className={styles.label}>{label}</span>
      {control}
      {help && <p className={styles.help}>{help}</p>}
    </div>
  );

  const toggle = (label: string, checked: boolean, onChange: (v: boolean) => void) => (
    <label className={styles.toggle}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );

  const dupLevel = prefs.groupDuplicates ? prefs.duplicateSensitivity : -1;
  const days = (n: number) => t("settings.days", { count: n });

  const render = (section: Section) => {
    switch (section) {
      case "appearance":
        return (
          <>
            <AppearanceThemes prefs={prefs} onTheme={onTheme} />
            {row(
              t("settings.language"),
              segmented(
                language,
                LANG_CHOICES.map((l) => ({ value: l, label: l === "system" ? t("settings.languageSystem") : l === "fr" ? "Français" : "English" })),
                (l) => {
                  setLanguage(l);
                  setLang(l);
                },
              ),
            )}
            {row(
              t("settings.uiFont"),
              segmented<Prefs["uiFont"]>(
                prefs.uiFont,
                UI_FONTS.map((f) => ({ value: f.id, label: f.id === "system" ? t("settings.fontSystem") : f.name })),
                (uiFont) => onPrefs({ uiFont }),
              ),
            )}
            {row(
              t("settings.sidebarDensity"),
              segmented<Prefs["sidebarDensity"]>(
                prefs.sidebarDensity,
                [
                  { value: "compact", label: t("settings.densityCompact") },
                  { value: "normal", label: t("settings.densityNormal") },
                  { value: "spacious", label: t("settings.densitySpacious") },
                ],
                (sidebarDensity) => onPrefs({ sidebarDensity }),
              ),
            )}
          </>
        );
      case "reading":
        return (
          <>
            {row(
              t("settings.articleFont"),
              <div className={styles.fontGrid}>
                {ARTICLE_FONTS.map((f) => (
                  <button
                    key={f.id}
                    className={prefs.articleFont === f.id ? styles.fontCardActive : styles.fontCard}
                    onClick={() => onPrefs({ articleFont: f.id })}
                  >
                    <span className={styles.fontSample} style={{ fontFamily: f.title }}>
                      Aa
                    </span>
                    <span className={styles.fontText}>
                      <span className={styles.fontName}>{f.id === "classic" ? t("settings.fontClassicName") : f.name}</span>
                      <span className={styles.fontDesc}>{t(f.descKey)}</span>
                    </span>
                  </button>
                ))}
              </div>,
            )}
            {row(
              t("settings.fontSize"),
              <div className={styles.stepper}>
                <button onClick={() => onPrefs({ readerFontSize: Math.max(MIN_FONT, prefs.readerFontSize - 1) })} disabled={prefs.readerFontSize <= MIN_FONT}>
                  −
                </button>
                <span>{prefs.readerFontSize} px</span>
                <button onClick={() => onPrefs({ readerFontSize: Math.min(MAX_FONT, prefs.readerFontSize + 1) })} disabled={prefs.readerFontSize >= MAX_FONT}>
                  +
                </button>
              </div>,
            )}
            {row(
              t("settings.lineWidth"),
              segmented<Prefs["readerWidth"]>(
                prefs.readerWidth,
                [
                  { value: "narrow", label: t("settings.widthNarrow") },
                  { value: "wide", label: t("settings.widthWide") },
                  { value: "full", label: t("settings.widthFull") },
                ],
                (readerWidth) => onPrefs({ readerWidth }),
              ),
            )}
            {row(
              t("settings.summaryLines"),
              <div className={styles.stepper}>
                <button onClick={() => onPrefs({ summaryLines: Math.max(0, prefs.summaryLines - 1) })} disabled={prefs.summaryLines <= 0}>
                  −
                </button>
                <span>{prefs.summaryLines === 0 ? t("settings.summaryNone") : t("settings.summaryLinesCount", { count: prefs.summaryLines })}</span>
                <button onClick={() => onPrefs({ summaryLines: Math.min(4, prefs.summaryLines + 1) })} disabled={prefs.summaryLines >= 4}>
                  +
                </button>
              </div>,
            )}
            {ai !== "unsupported" && ai !== "deviceNotEligible" && (
              <div className={styles.row}>
                {toggle(t("ai.autoSummarize"), prefs.autoSummarize, (autoSummarize) => onPrefs({ autoSummarize }))}
                <p className={styles.help}>{t("ai.autoSummarizeHelp")}</p>
              </div>
            )}
          </>
        );
      case "feeds":
        return (
          <>
            {row(
              t("settings.refreshEvery"),
              select(
                prefs.refreshMinutes,
                withCurrent([15, 30, 60, 120, 360], prefs.refreshMinutes).map((v) => ({
                  value: v,
                  label: v < 60 ? t("settings.minutes", { count: v }) : t("settings.hours", { count: v / 60 }),
                })),
                (refreshMinutes) => onPrefs({ refreshMinutes }),
              ),
            )}
            {row(
              t("settings.markReadDelay"),
              select(
                prefs.markReadDelay,
                withCurrent([0, 5, 10, 30, -1], prefs.markReadDelay).map((v) => ({
                  value: v,
                  label: v === 0 ? t("settings.immediately") : v < 0 ? t("settings.never") : t("settings.afterSeconds", { count: v }),
                })),
                (markReadDelay) => onPrefs({ markReadDelay }),
              ),
            )}
            {row(
              t("settings.duplicates"),
              segmented(
                dupLevel,
                [
                  { value: -1, label: t("settings.dupOff") },
                  { value: 0, label: t("settings.dupLow") },
                  { value: 1, label: t("settings.dupNormal") },
                  { value: 2, label: t("settings.dupHigh") },
                ],
                onDuplicates,
              ),
              t("settings.duplicatesHelp"),
            )}
            <div className={styles.row}>
              {toggle(t("settings.autoMarkRead"), prefs.autoMarkReadEnabled, (autoMarkReadEnabled) => onPrefs({ autoMarkReadEnabled }))}
              {select(
                prefs.autoMarkReadDays,
                withCurrent([1, 2, 3, 7, 14, 30], prefs.autoMarkReadDays).map((v) => ({ value: v, label: days(v) })),
                (autoMarkReadDays) => onPrefs({ autoMarkReadDays }),
              )}
              <p className={styles.help}>{t("settings.autoMarkReadHelp")}</p>
            </div>
            {row(
              t("settings.retention"),
              select(
                prefs.retentionDays,
                withCurrent([14, 30, 60, 90, 180, 365, 0], prefs.retentionDays)
                  .sort((a, b) => (a === 0 ? 1 : b === 0 ? -1 : a - b))
                  .map((v) => ({ value: v, label: v === 0 ? t("settings.forever") : days(v) })),
                (retentionDays) => onPrefs({ retentionDays }),
              ),
              t("settings.retentionHelp"),
            )}
            <OfflineSettings prefs={prefs} onPrefs={onPrefs} toggle={toggle} select={select} />
            <ArchiveSettings prefs={prefs} onPrefs={onPrefs} toggle={toggle} />
          </>
        );
      case "notifications":
        return (
          <NotificationSettings
            prefs={prefs}
            onPrefs={onPrefs}
            feeds={feeds}
            folders={folders}
            smartFolders={smartFolders}
            toggle={toggle}
            segmented={segmented}
          />
        );
      case "filters":
        return <FiltersPanel feeds={feeds} onChanged={onChanged} onEditingChange={setFiltersEditing} />;
      case "sync":
        return <SyncSection prefs={prefs} onPrefs={onPrefs} onChanged={onChanged} />;
      case "backup":
        return <BackupSection prefs={prefs} onPrefs={onPrefs} />;
    }
  };

  return (
    <div className={screen.screen}>
      <header className={screen.header} data-tauri-drag-region>
        <h2 data-tauri-drag-region>{t("settings.title")}</h2>
        <span className={screen.spacer} data-tauri-drag-region />
        <button className={styles.button} onClick={onClose}>
          {t("settings.done")}
        </button>
      </header>
      <div className={screen.body}>
        <div className={screen.columns}>
          {COLUMNS.map((ids, i) => (
            <div key={i} className={screen.column}>
              {ids.map((id) => {
                const s = SECTIONS.find((x) => x.id === id)!;
                return (
                  <section
                    key={s.id}
                    ref={(el) => {
                      cards.current[s.id] = el;
                    }}
                    className={screen.panel}
                    style={{ "--tint": s.tint } as React.CSSProperties}
                  >
                    <h3>
                      {s.icon} {t(s.labelKey)}
                    </h3>
                    <div className={screen.panelBody}>{render(s.id)}</div>
                  </section>
                );
              })}
              {i === UPDATES_COLUMN && <UpdateSettings updater={updater} />}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
