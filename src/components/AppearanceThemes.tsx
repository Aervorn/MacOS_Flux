import { useTranslation } from "react-i18next";
import type { Prefs } from "../api";
import { APPEARANCES, THEMES, THEME_ACCENTS, migrateAccent, migrateAppearance, type ThemeChoice } from "../theme";
import Segmented from "./Segmented";
import styles from "./AppearanceThemes.module.css";

interface Props {
  prefs: Prefs;
  onTheme: (patch: Partial<ThemeChoice>) => void;
}

/** Réglages › Apparence : système, clair ou sombre, puis la couleur d'accent (comme Nuvora et Glypho). */
export default function AppearanceThemes({ prefs, onTheme }: Props) {
  const { t } = useTranslation();
  const appearance = migrateAppearance(prefs.appearance);
  const accent = migrateAccent(prefs.accent);

  return (
    <>
      <div className={styles.group}>
        <span className={styles.label}>{t("settings.appearance")}</span>
        <Segmented
          label={t("settings.appearance")}
          value={appearance}
          options={APPEARANCES.map((a) => ({ value: a, label: t(`settings.appearance_${a}`) }))}
          onPick={(value) => onTheme({ appearance: value })}
        />
        <p className={styles.help}>{t("settings.appearanceHelp")}</p>
      </div>
      <div className={styles.group}>
        <span className={styles.label}>{t("settings.accent")}</span>
        <div className={styles.accents} role="radiogroup" aria-label={t("settings.accent")}>
          {THEMES.map((theme) => {
            const label = t(`settings.theme_${theme}`);
            const color = THEME_ACCENTS[theme];
            return (
              <button
                key={theme}
                type="button"
                role="radio"
                aria-checked={theme === accent}
                aria-label={label}
                title={label}
                className={`${styles.dot} ${theme === accent ? styles.dotSelected : ""} ${theme === "system" ? styles.dotSystem : ""}`}
                style={color ? { background: color } : undefined}
                onClick={() => onTheme({ accent: theme })}
              />
            );
          })}
          <span className={styles.accentName}>{t(`settings.theme_${accent}`)}</span>
        </div>
      </div>
    </>
  );
}
