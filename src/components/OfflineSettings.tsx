import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Select, SettingRow, Switch } from "aervorn-ui";
import { api, type OfflineInfo, type Prefs } from "../api";
import { countPending, onOfflineProgress, prepareOffline, type OfflineProgress } from "../offline";
import { formatSize } from "../format";

interface Props {
  prefs: Prefs;
  onPrefs: (patch: Partial<Prefs>) => void;
  /** Lignes placées entre la lecture hors ligne et le cache. */
  children?: ReactNode;
}

const LIMITS_MB = [250, 500, 1024, 2048, 5120];

/** Lecture hors ligne et taille du cache d'images. */
export default function OfflineSettings({ prefs, onPrefs, children }: Props) {
  const { t, i18n } = useTranslation();
  const [info, setInfo] = useState<OfflineInfo | null>(null);
  const [progress, setProgress] = useState<OfflineProgress>(null);
  const [pending, setPending] = useState<number | null>(null);
  useEffect(() => onOfflineProgress(setProgress), []);
  // Articles qui attendent encore leur texte complet (recompté à chaque fin de préparation)
  useEffect(() => {
    if (progress === null && prefs.offlineEnabled) void countPending().then(setPending);
  }, [progress, prefs.offlineEnabled]);

  const load = useCallback(() => api.offlineStatus().then(setInfo).catch(() => undefined), []);
  useEffect(() => {
    void load();
  }, [load]);

  // Pendant une préparation, on suit la taille du cache.
  useEffect(() => {
    if (!info?.working) return;
    const id = setInterval(() => void load(), 2000);
    return () => clearInterval(id);
  }, [info?.working, load]);

  // Après un changement de réglage, on laisse le temps de l'enregistrer puis on applique.
  const apply = () =>
    setTimeout(() => {
      prepareOffline()
        .catch(() => undefined)
        .finally(() => void load());
      void load();
    }, 300);

  const limits = LIMITS_MB.includes(prefs.imageCacheLimitMb) ? LIMITS_MB : [...LIMITS_MB, prefs.imageCacheLimitMb].sort((a, b) => a - b);
  const size = (bytes: number) => formatSize(bytes, t, i18n.language);
  const idle = !progress && !info?.working;
  const state = progress
    ? t("settings.offlineArticles", { done: progress.done, total: progress.total })
    : info?.working
      ? t("settings.cachePreparing")
      : pending
        ? t("settings.offlinePending", { count: pending })
        : t("settings.offlineReady");
  const clearCache = () =>
    api
      .clearImageCache()
      .catch(() => undefined)
      .finally(() => void load());

  return (
    <>
      <SettingRow label={t("settings.offlineEnabled")} help={prefs.offlineEnabled ? state : t("settings.offlineHelp")}>
        {prefs.offlineEnabled && idle && (
          <button type="button" className="button" onClick={apply}>
            {t("settings.offlineNow")}
          </button>
        )}
        <Switch
          label={t("settings.offlineEnabled")}
          checked={prefs.offlineEnabled}
          onChange={(offlineEnabled) => {
            onPrefs({ offlineEnabled });
            if (offlineEnabled) apply();
          }}
        />
      </SettingRow>
      {children}
      <SettingRow
        label={t("settings.cacheLimit")}
        help={info ? t("settings.cacheUsed", { size: size(info.cacheBytes) }) : t("settings.cacheLimitHelp")}
      >
        <button type="button" className="button" onClick={() => void clearCache()}>
          {t("settings.cacheClear")}
        </button>
        <Select
          label={t("settings.cacheLimit")}
          value={prefs.imageCacheLimitMb}
          options={limits.map((mb) => [mb, size(mb * 1024 * 1024)])}
          onChange={(imageCacheLimitMb) => {
            onPrefs({ imageCacheLimitMb });
            apply();
          }}
        />
      </SettingRow>
    </>
  );
}
