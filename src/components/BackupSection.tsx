import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ask } from "@tauri-apps/plugin-dialog";
import { Select, SettingRow, Switch } from "aervorn-ui";
import { api, type BackupFile, type BackupInfo, type Prefs } from "../api";
import { errorMessage } from "../errors";
import { formatPublished, formatSize } from "../format";

const KEEP = [3, 7, 14, 30];

/** Date d'une sauvegarde, d'après son nom (« Flux 2026-11-24 17.30.zip ») : celle du fichier change quand iCloud le télécharge. */
export function backupDate(name: string, lang: string): string {
  const m = /(\d{4})-(\d\d)-(\d\d) (\d\d)\.(\d\d)/.exec(name);
  if (!m) return name.replace(/^Flux /, "").replace(/\.zip$/, "");
  const [year, month, day, hours, minutes] = m.slice(1).map(Number);
  return new Date(year, month - 1, day, hours, minutes).toLocaleString(lang, { dateStyle: "medium", timeStyle: "short" });
}

/** État de la sauvegarde. À appeler hors de la section : son résumé en a besoin quand elle est repliée. */
export function useBackup(prefs: Prefs) {
  const { t, i18n } = useTranslation();
  const [info, setInfo] = useState<BackupInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  /** Chemin de la sauvegarde à restaurer. La plus récente au départ, puis inchangé tant qu'elle existe. */
  const [chosen, setChosen] = useState<string | null>(null);

  const load = useCallback(
    () =>
      api
        .backupStatus()
        .then((next) => {
          setInfo(next);
          setChosen((path) => (next.backups.some((b) => b.path === path) ? path : (next.backups[0]?.path ?? null)));
        })
        .catch(() => undefined),
    [],
  );
  useEffect(() => {
    void load();
    const id = setInterval(() => void load(), 3000);
    return () => clearInterval(id);
  }, [load]);

  const backupNow = async () => {
    setBusy(true);
    setNotice(null);
    try {
      await api.backupNow();
    } catch {
      /* l'erreur s'affiche dans l'état */
    } finally {
      setBusy(false);
      void load();
    }
  };

  const restore = async ({ path, name }: BackupFile) => {
    const ok = await ask(t("backup.restoreConfirm", { name }), {
      title: t("backup.restoreTitle"),
      okLabel: t("backup.restore"),
      cancelLabel: t("addFeed.cancel"),
      kind: "warning",
    });
    if (!ok) return;
    setBusy(true);
    setNotice(null);
    try {
      // Flux se relance : les boutons restent inactifs jusque-là
      if (await api.restoreBackup(path)) return;
      // En développement l'app ne se relance pas seule : on propose de quitter tout de suite.
      const quit = await ask(t("backup.relaunchManually"), {
        title: t("backup.restoreTitle"),
        okLabel: t("backup.quitNow"),
        cancelLabel: t("backup.later"),
        kind: "info",
      });
      if (quit) await api.quitApp();
      else setNotice(t("backup.relaunchManually"));
    } catch (e) {
      setNotice(errorMessage(e, t));
    }
    setBusy(false);
    void load();
  };

  // iCloud Drive coupé : la sauvegarde quotidienne ne se fait pas, sans erreur signalée
  const raw = info?.error ?? (info && prefs.backupEnabled && !info.icloudAvailable ? "icloud_unavailable" : null);
  const error = raw ? errorMessage(raw, t) : null;
  const working = busy || (info?.working ?? false);
  const last = info?.lastBackup ? formatPublished(info.lastBackup, i18n.language) : null;

  const summary = error ? (
    <span className="error-text">{error}</span>
  ) : !prefs.backupEnabled ? (
    t("settings.offFeminine")
  ) : working ? (
    t("backup.working")
  ) : last ? (
    t("settings.last", { date: last })
  ) : (
    info && t("backup.never")
  );

  const backups = info?.backups ?? [];
  return { info, backups, current: backups.find((b) => b.path === chosen), choose: setChosen, working, error, notice, last, summary, backupNow, restore };
}

interface Props {
  prefs: Prefs;
  onPrefs: (patch: Partial<Prefs>) => void;
  backup: ReturnType<typeof useBackup>;
}

/** Réglages › Sauvegarde : une archive par jour dans iCloud Drive, et restauration. */
export default function BackupSection({ prefs, onPrefs, backup }: Props) {
  const { t, i18n } = useTranslation();
  const { info, backups, current, working, error, notice, last } = backup;
  const origin = (b: BackupFile) => `${b.device} · ${b.downloaded ? formatSize(b.size, t, i18n.language) : t("backup.notDownloaded")}`;

  return (
    <>
      <SettingRow label={t("backup.enable")} help={t("backup.help")}>
        <Switch label={t("backup.enable")} checked={prefs.backupEnabled} onChange={(backupEnabled) => onPrefs({ backupEnabled })} />
      </SettingRow>
      <SettingRow label={t("backup.keep")}>
        <Select
          label={t("backup.keep")}
          value={prefs.backupKeep}
          onChange={(backupKeep) => onPrefs({ backupKeep })}
          options={(KEEP.includes(prefs.backupKeep) ? KEEP : [...KEEP, prefs.backupKeep].sort((a, b) => a - b)).map((n) => [
            n,
            t("backup.keepCount", { count: n }),
          ])}
        />
      </SettingRow>
      <SettingRow label={t("backup.includeArchive")} help={t("backup.includeArchiveHelp")}>
        <Switch
          label={t("backup.includeArchive")}
          checked={prefs.backupIncludeArchive}
          onChange={(backupIncludeArchive) => onPrefs({ backupIncludeArchive })}
        />
      </SettingRow>
      <SettingRow
        label={working ? t("backup.working") : last ? t("backup.last", { date: last }) : t("backup.never")}
        help={
          (error || notice) && (
            <>
              {error && <div className="error-text selectable">{error}</div>}
              {notice && <div className="selectable">{notice}</div>}
            </>
          )
        }
      >
        <button type="button" className="button" onClick={() => void backup.backupNow()} disabled={working}>
          {t("backup.now")}
        </button>
      </SettingRow>
      <SettingRow label={t("backup.available")} help={current ? origin(current) : info && t("backup.none")}>
        {current && (
          <>
            <Select
              label={t("backup.available")}
              wide
              value={current.path}
              disabled={working}
              onChange={backup.choose}
              options={backups.map((b) => [b.path, `${backupDate(b.name, i18n.language)} · ${origin(b)}`])}
            />
            <button type="button" className="button" onClick={() => void backup.restore(current)} disabled={working}>
              {t("backup.restore")}
            </button>
          </>
        )}
      </SettingRow>
    </>
  );
}
