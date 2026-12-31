import { useTranslation } from "react-i18next";
import { Segmented, SettingRow } from "aervorn-ui";
import type { Prefs } from "../api";
import { APPEARANCES, THEMES, THEME_ACCENTS, migrateAccent, migrateAppearance, type ThemeChoice } from "../theme";
import styles from "./AppearanceThemes.module.css";

interface Props {
  prefs: Prefs;
  onTheme: (patch: Partial<ThemeChoice>) => void;
}

/** Réglages › Apparence : système, clair ou sombre, puis la couleur d'accent (comme Nuvora et Glypho). */
export default function AppearanceThemes({ prefs, onTheme }: Props) {
  const { t } = useTranslation();
  const accent = migrateAccent(prefs.accent);

  return (
    <>
      <SettingRow label={t("settings.appearance")}>
        <Segmented
          label={t("settings.appearance")}
          value={migrateAppearance(prefs.appearance)}
          options={APPEARANCES.map((a) => [a, t(`settings.appearance_${a}`)] as const)}
          onChange={(appearance) => onTheme({ appearance })}
        />
      </SettingRow>
      <SettingRow label={t("settings.accent")} help={t(`settings.theme_${accent}`)}>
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
        </div>
      </SettingRow>
    </>
  );
}
