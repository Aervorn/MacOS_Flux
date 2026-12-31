import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Segmented, Select, SettingRow, SettingsGroup, SettingsList, SettingsSection, Switch, UpdateSettings } from "aervorn-ui";
import { Archive, Bell, BookOpen, Cloud, Palette, Rss, SlidersHorizontal } from "lucide-react";
import { api, type AiStatus, type Prefs, type SidebarFeed, type SidebarFolder, type SidebarSmartFolder } from "../api";
import { LANG_CHOICES, langChoice, setLang, type LangChoice } from "../i18n";
import { migrateAppearance, type ThemeChoice } from "../theme";
import { ARTICLE_FONTS, UI_FONTS } from "../fonts";
import { updater } from "../updater";
import AppearanceThemes from "./AppearanceThemes";
import ArchiveSettings from "./ArchiveSettings";
import BackupSection, { useBackup } from "./BackupSection";
import FiltersPanel, { useFilters } from "./FiltersPanel";
import NotificationSettings, { useNotifications } from "./NotificationSettings";
import OfflineSettings from "./OfflineSettings";
import SyncSection, { useSync } from "./SyncSection";
import screen from "./SettingsScreen.module.css";

/** Sections auxquelles un menu ou la découverte de Flux mène directement. */
export type RevealedSection = "filters" | "sync";

const MIN_FONT = 13;
const MAX_FONT = 28;
const MAX_SUMMARY_LINES = 4;
/** « Jamais », pour marquer comme lus les anciens articles (réglage désactivé). */
const NEVER = 0;

/** Valeurs proposées, plus la valeur actuelle si elle n'y figure pas (réglage importé). */
const withCurrent = (values: number[], current: number) => (values.includes(current) ? values : [...values, current].sort((a, b) => a - b));
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

interface Props {
  /** Section à déplier et à montrer ; `null` : chaque section reste comme l'utilisateur l'a laissée. */
  reveal: RevealedSection | null;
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

/** Réglages : une colonne de sections dépliables (règles dans DESIGN.md d'aervorn-ui). Le contenu d'une section repliée
 *  n'est pas monté : ce que montrent les résumés est chargé ici. */
export default function SettingsScreen({ reveal, prefs, onPrefs, onTheme, onDuplicates, feeds, folders, smartFolders, onChanged, onClose }: Props) {
  const { t, i18n } = useTranslation();
  const [language, setLanguage] = useState<LangChoice>(langChoice);
  const [filtersEditing, setFiltersEditing] = useState(false);
  const [ai, setAi] = useState<AiStatus>("unsupported");
  useEffect(() => {
    api.aiStatus().then(setAi).catch(() => undefined);
  }, []);
  const filters = useFilters();
  const notifications = useNotifications(prefs);
  const backup = useBackup(prefs);
  const sync = useSync({ prefs, onPrefs, onChanged });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Dans les filtres, Échap ferme d'abord le formulaire ou la confirmation.
      if (e.key === "Escape" && !filtersEditing) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, filtersEditing]);

  const days = (n: number) => t("settings.days", { count: n });
  const refreshLabel = (n: number) => (n < 60 ? t("settings.minutes", { count: n }) : t("settings.hours", { count: n / 60 }));
  const articleFont = ARTICLE_FONTS.find((f) => f.id === prefs.articleFont) ?? ARTICLE_FONTS[0];
  const fontName = (f: (typeof ARTICLE_FONTS)[number]) => (f.id === "classic" ? t("settings.fontClassicName") : f.name);
  const oldArticles = prefs.autoMarkReadEnabled ? prefs.autoMarkReadDays : NEVER;

  return (
    <div className={screen.screen}>
      <header className={screen.header} data-tauri-drag-region>
        <h2 data-tauri-drag-region>{t("settings.title")}</h2>
        <span className={screen.spacer} data-tauri-drag-region />
        <button type="button" className="button" onClick={onClose}>
          {t("settings.done")}
        </button>
      </header>
      <div className={screen.body}>
        <SettingsList>
          <SettingsSection
            id="appearance"
            icon={Palette}
            title={t("settings.sectionAppearance")}
            summary={`${t(`settings.appearance_${migrateAppearance(prefs.appearance)}`)} · ${i18n.language === "fr" ? "Français" : "English"}`}
            defaultOpen
          >
            <AppearanceThemes prefs={prefs} onTheme={onTheme} />
            <SettingRow label={t("settings.language")}>
              <Segmented
                label={t("settings.language")}
                value={language}
                options={LANG_CHOICES.map((l) => [l, l === "system" ? t("settings.languageSystem") : l === "fr" ? "Français" : "English"] as const)}
                onChange={(l) => {
                  setLanguage(l);
                  setLang(l);
                }}
              />
            </SettingRow>
            <SettingRow label={t("settings.uiFont")}>
              <Segmented
                label={t("settings.uiFont")}
                value={prefs.uiFont}
                options={UI_FONTS.map((f) => [f.id, f.id === "system" ? t("settings.fontSystem") : f.name] as const)}
                onChange={(uiFont) => onPrefs({ uiFont })}
              />
            </SettingRow>
            <SettingRow label={t("settings.sidebarDensity")}>
              <Segmented
                label={t("settings.sidebarDensity")}
                value={prefs.sidebarDensity}
                options={[
                  ["compact", t("settings.densityCompact")],
                  ["normal", t("settings.densityNormal")],
                  ["spacious", t("settings.densitySpacious")],
                ]}
                onChange={(sidebarDensity) => onPrefs({ sidebarDensity })}
              />
            </SettingRow>
          </SettingsSection>

          <SettingsSection
            id="reading"
            icon={BookOpen}
            tint="purple"
            title={t("settings.sectionReading")}
            summary={`${fontName(articleFont)} · ${prefs.readerFontSize} px`}
          >
            <SettingRow
              label={t("settings.articleFont")}
              help={
                <span className={screen.sample} style={{ fontFamily: articleFont.body ?? "var(--font-ui)" }}>
                  <strong style={{ fontFamily: articleFont.title }}>{t("settings.fontSampleTitle")}</strong> {t("settings.fontSample")}
                </span>
              }
            >
              <Select
                label={t("settings.articleFont")}
                value={articleFont.id}
                options={ARTICLE_FONTS.map((f) => [f.id, fontName(f)])}
                onChange={(id) => onPrefs({ articleFont: id })}
              />
            </SettingRow>
            <SettingRow label={t("settings.fontSize")}>
              <Select
                label={t("settings.fontSize")}
                value={prefs.readerFontSize}
                options={withCurrent(range(MIN_FONT, MAX_FONT), prefs.readerFontSize).map((n) => [n, `${n} px`])}
                onChange={(readerFontSize) => onPrefs({ readerFontSize })}
              />
            </SettingRow>
            <SettingRow label={t("settings.lineWidth")}>
              <Segmented
                label={t("settings.lineWidth")}
                value={prefs.readerWidth}
                options={[
                  ["narrow", t("settings.widthNarrow")],
                  ["wide", t("settings.widthWide")],
                  ["full", t("settings.widthFull")],
                ]}
                onChange={(readerWidth) => onPrefs({ readerWidth })}
              />
            </SettingRow>
            <SettingRow label={t("settings.summaryLines")}>
              <Select
                label={t("settings.summaryLines")}
                value={prefs.summaryLines}
                options={withCurrent(range(0, MAX_SUMMARY_LINES), prefs.summaryLines).map((n) => [
                  n,
                  n === 0 ? t("settings.summaryNone") : t("settings.summaryLinesCount", { count: n }),
                ])}
                onChange={(summaryLines) => onPrefs({ summaryLines })}
              />
            </SettingRow>
            {ai !== "unsupported" && ai !== "deviceNotEligible" && (
              <SettingRow label={t("ai.autoSummarize")} help={t("ai.autoSummarizeHelp")}>
                <Switch label={t("ai.autoSummarize")} checked={prefs.autoSummarize} onChange={(autoSummarize) => onPrefs({ autoSummarize })} />
              </SettingRow>
            )}
          </SettingsSection>

          <SettingsSection id="feeds" icon={Rss} tint="green" title={t("settings.sectionFeeds")} summary={refreshLabel(prefs.refreshMinutes)}>
            <SettingsGroup title={t("settings.groupRefresh")} />
            <SettingRow label={t("settings.refreshEvery")}>
              <Select
                label={t("settings.refreshEvery")}
                value={prefs.refreshMinutes}
                options={withCurrent([15, 30, 60, 120, 360], prefs.refreshMinutes).map((v) => [v, refreshLabel(v)])}
                onChange={(refreshMinutes) => onPrefs({ refreshMinutes })}
              />
            </SettingRow>
            <SettingRow label={t("settings.markReadDelay")}>
              <Select
                label={t("settings.markReadDelay")}
                value={prefs.markReadDelay}
                options={withCurrent([0, 5, 10, 30, -1], prefs.markReadDelay).map((v) => [
                  v,
                  v === 0 ? t("settings.immediately") : v < 0 ? t("settings.never") : t("settings.afterSeconds", { count: v }),
                ])}
                onChange={(markReadDelay) => onPrefs({ markReadDelay })}
              />
            </SettingRow>
            <SettingRow label={t("settings.autoMarkRead")} help={t("settings.autoMarkReadHelp")}>
              <Select
                label={t("settings.autoMarkRead")}
                value={oldArticles}
                options={[...withCurrent([1, 2, 3, 7, 14, 30], prefs.autoMarkReadDays), NEVER].map((v) => [
                  v,
                  v === NEVER ? t("settings.never") : days(v),
                ])}
                onChange={(v) => onPrefs(v === NEVER ? { autoMarkReadEnabled: false } : { autoMarkReadEnabled: true, autoMarkReadDays: v })}
              />
            </SettingRow>
            <SettingRow label={t("settings.duplicates")} help={t("settings.duplicatesHelp")}>
              <Segmented
                label={t("settings.duplicates")}
                value={prefs.groupDuplicates ? prefs.duplicateSensitivity : -1}
                options={[
                  [-1, t("settings.dupOff")],
                  [0, t("settings.dupLow")],
                  [1, t("settings.dupNormal")],
                  [2, t("settings.dupHigh")],
                ]}
                onChange={onDuplicates}
              />
            </SettingRow>
            <SettingsGroup title={t("settings.groupStorage")} />
            <SettingRow label={t("settings.retention")} help={t("settings.retentionHelp")}>
              <Select
                label={t("settings.retention")}
                value={prefs.retentionDays}
                options={withCurrent([14, 30, 60, 90, 180, 365, 0], prefs.retentionDays)
                  .sort((a, b) => (a === 0 ? 1 : b === 0 ? -1 : a - b))
                  .map((v) => [v, v === 0 ? t("settings.forever") : days(v)])}
                onChange={(retentionDays) => onPrefs({ retentionDays })}
              />
            </SettingRow>
            <OfflineSettings prefs={prefs} onPrefs={onPrefs}>
              <ArchiveSettings prefs={prefs} onPrefs={onPrefs} />
            </OfflineSettings>
          </SettingsSection>

          <SettingsSection
            id="filters"
            icon={SlidersHorizontal}
            tint="purple"
            title={t("settings.sectionFilters")}
            summary={filters.summary}
            reveal={reveal === "filters"}
          >
            <FiltersPanel filters={filters} feeds={feeds} onChanged={onChanged} onEditingChange={setFiltersEditing} />
          </SettingsSection>

          <SettingsSection id="notifications" icon={Bell} title={t("settings.sectionNotifications")} summary={notifications.summary}>
            <NotificationSettings
              prefs={prefs}
              onPrefs={onPrefs}
              feeds={feeds}
              folders={folders}
              smartFolders={smartFolders}
              notifications={notifications}
            />
          </SettingsSection>

          <SettingsSection id="backup" icon={Archive} title={t("settings.sectionBackup")} summary={backup.summary}>
            <BackupSection prefs={prefs} onPrefs={onPrefs} backup={backup} />
          </SettingsSection>

          <SettingsSection
            id="sync"
            icon={Cloud}
            tint="green"
            title={t("settings.sectionSync")}
            summary={sync.summary}
            reveal={reveal === "sync"}
          >
            <SyncSection sync={sync} />
          </SettingsSection>

          <UpdateSettings updater={updater} />
        </SettingsList>
      </div>
    </div>
  );
}
