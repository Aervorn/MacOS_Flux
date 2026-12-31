import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { SettingRow, Switch } from "aervorn-ui";
import { api, type Prefs, type SyncStatus } from "../api";
import { errorMessage } from "../errors";
import { formatPublished } from "../format";

interface Options {
  prefs: Prefs;
  onPrefs: (patch: Partial<Prefs>) => void;
  /** Recharge la barre latérale et la liste (la synchro a pu changer des choses). */
  onChanged: () => void;
}

/** État de la synchronisation. À appeler hors de la section : son résumé en a besoin quand elle est repliée. */
export function useSync({ prefs, onPrefs, onChanged }: Options) {
  const { t, i18n } = useTranslation();
  const [status, setStatus] = useState<SyncStatus | null>(null);
  const [busy, setBusy] = useState(false);
  /** Échec d'une action, oublié dès qu'une synchro suivante réussit. */
  const [failure, setFailure] = useState<{ raw: string; lastSync: number | null } | null>(null);

  const load = useCallback(() => api.syncStatus().then(setStatus).catch(() => undefined), []);
  useEffect(() => {
    void load();
    const id = setInterval(() => void load(), 2000);
    return () => clearInterval(id);
  }, [load]);

  const lastSync = status?.lastSync ?? null;
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setFailure(null);
    try {
      await action();
      onChanged();
    } catch (e) {
      setFailure({ raw: String(e), lastSync });
    } finally {
      setBusy(false);
      void load();
    }
  };

  const toggle = (enabled: boolean) => {
    onPrefs({ syncEnabled: enabled });
    return run(() => api.syncApply(enabled));
  };

  const raw = status?.error ?? (failure && failure.lastSync === lastSync ? failure.raw : null);
  const error = raw ? errorMessage(raw, t) : null;
  const incompatible = status && status.incompatible.length > 0 ? t("sync.incompatible", { names: status.incompatible.map((o) => o.name).join(", ") }) : null;
  const date = (secs: number) => formatPublished(secs, i18n.language);

  const problem = error ?? (prefs.syncEnabled ? incompatible : null);
  const summary = problem ? (
    <span className="error-text">{problem}</span>
  ) : !prefs.syncEnabled ? (
    t("settings.offFeminine")
  ) : lastSync ? (
    t("settings.last", { date: date(lastSync) })
  ) : (
    t("sync.never")
  );

  return { enabled: prefs.syncEnabled, status, busy, error, incompatible, summary, date, toggle, syncNow: () => run(api.syncNow) };
}

/** Réglages › Synchronisation : activer la synchro iCloud Drive et voir où elle en est. */
export default function SyncSection({ sync }: { sync: ReturnType<typeof useSync> }) {
  const { t } = useTranslation();
  const { enabled, status, busy, error, incompatible, date } = sync;
  const others = status?.others ?? [];

  return (
    <>
      <SettingRow label={t("sync.enable")} help={t("sync.help")}>
        <Switch label={t("sync.enable")} checked={enabled} disabled={busy} onChange={(on) => void sync.toggle(on)} />
      </SettingRow>
      {error && <SettingRow label={<span className="error-text selectable">{error}</span>} />}
      {enabled && (
        <>
          {incompatible && <SettingRow label={<span className="error-text selectable">{incompatible}</span>} />}
          <SettingRow
            label={status?.syncing || busy ? t("sync.syncing") : status?.lastSync ? t("sync.lastSync", { date: date(status.lastSync) }) : t("sync.never")}
            help={
              others.length > 0
                ? others.map((o) => <div key={o.name + o.updated}>{`${o.name} · ${t("sync.updated", { date: date(o.updated) })}`}</div>)
                : status && !error && t("sync.noOther")
            }
          >
            <button type="button" className="button" onClick={() => void sync.syncNow()} disabled={busy}>
              {t("sync.now")}
            </button>
          </SettingRow>
        </>
      )}
    </>
  );
}
