import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { SettingRow, Switch } from "aervorn-ui";
import { api, type ArchiveInfo, type Prefs } from "../api";
import { formatSize } from "../format";

interface Props {
  prefs: Prefs;
  onPrefs: (patch: Partial<Prefs>) => void;
}

/** Réglage « Archiver les images des favoris », avec l'état de l'archive. */
export default function ArchiveSettings({ prefs, onPrefs }: Props) {
  const { t, i18n } = useTranslation();
  const [info, setInfo] = useState<ArchiveInfo | null>(null);
  const [working, setWorking] = useState(false);

  const load = useCallback(() => api.archiveStatus().then(setInfo).catch(() => undefined), []);
  useEffect(() => {
    void load();
  }, [load]);

  const archiveNow = () => {
    setWorking(true);
    api
      .archivePending()
      .catch(() => undefined)
      .finally(() => {
        setWorking(false);
        void load();
      });
  };

  // Pendant un archivage lancé ailleurs (étoile, démarrage), on rafraîchit l'état.
  useEffect(() => {
    if (!info?.working) return;
    const id = setInterval(() => void load(), 1500);
    return () => clearInterval(id);
  }, [info?.working, load]);

  const busy = working || info?.working;
  const pending = !busy && prefs.archiveFavorites && info !== null && info.pending > 0;
  const state =
    info &&
    (busy
      ? t("settings.archiving")
      : pending
        ? t("settings.archivePending", { count: info.pending })
        : t("settings.archiveDone", { count: info.archived, size: formatSize(info.bytes, t, i18n.language) }));
  const label = t("settings.archiveFavorites");

  return (
    <SettingRow label={label} help={prefs.archiveFavorites && state ? state : t("settings.archiveHelp")}>
      {pending && (
        <button type="button" className="button" onClick={archiveNow}>
          {t("settings.archiveRetry")}
        </button>
      )}
      <Switch
        label={label}
        checked={prefs.archiveFavorites}
        onChange={(archiveFavorites) => {
          onPrefs({ archiveFavorites });
          if (archiveFavorites) setTimeout(archiveNow, 300); // laisse le temps d'enregistrer le réglage
        }}
      />
    </SettingRow>
  );
}
