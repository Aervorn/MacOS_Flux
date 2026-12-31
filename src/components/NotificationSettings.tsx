import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { X } from "lucide-react";
import { Checklist, Segmented, SettingRow, Switch } from "aervorn-ui";
import { api, type NotificationPermission, type Prefs, type SidebarFeed, type SidebarFolder, type SidebarSmartFolder } from "../api";
import { errorMessage } from "../errors";
import styles from "./NotificationSettings.module.css";

/** Une sélection vide ne déclenche aucune notification. */
const nothingChosen = (prefs: Prefs) =>
  !prefs.notifyAll && prefs.notifyFeeds.length + prefs.notifyFolders.length + prefs.notifySmartFolders.length + prefs.notifyKeywords.length === 0;

/** État donné par macOS. À appeler hors de la section : son résumé en a besoin quand elle est repliée. */
export function useNotifications(prefs: Prefs) {
  const { t } = useTranslation();
  const [permission, setPermission] = useState<NotificationPermission>("unknown");
  // Lancement à l'ouverture de session : l'état est celui de macOS (fichier de lancement), pas un réglage de la base
  const [launchAtLogin, setLaunchAtLogin] = useState(false);
  useEffect(() => {
    api.launchAtLogin().then(setLaunchAtLogin).catch(() => undefined);
  }, []);

  // Autorisation de macOS : au chargement, et au retour dans Flux (après un passage dans les Réglages Système)
  useEffect(() => {
    const check = () => void api.notificationPermission().then(setPermission).catch(() => undefined);
    check();
    window.addEventListener("focus", check);
    return () => window.removeEventListener("focus", check);
  }, []);

  const warning =
    permission === "denied"
      ? t("notifications.summaryDenied")
      : !prefs.notifyEnabled
        ? null
        : permission === "notDetermined"
          ? t("notifications.summaryNotDetermined")
          : nothingChosen(prefs)
            ? t("notifications.summaryEmpty")
            : null;
  const summary = warning ? (
    <span className="error-text">{warning}</span>
  ) : prefs.notifyEnabled ? (
    t("notifications.summaryOn", { scope: t(prefs.notifyAll ? "notifications.scopeAll" : "notifications.scopeSome") })
  ) : (
    t("notifications.summaryOff")
  );

  return { permission, setPermission, launchAtLogin, setLaunchAtLogin, summary };
}

interface Props {
  prefs: Prefs;
  onPrefs: (patch: Partial<Prefs>) => void;
  feeds: SidebarFeed[];
  folders: SidebarFolder[];
  smartFolders: SidebarSmartFolder[];
  notifications: ReturnType<typeof useNotifications>;
}

/** Réglages › Notifications : quels nouveaux articles signaler, et la barre des menus. */
export default function NotificationSettings({ prefs, onPrefs, feeds, folders, smartFolders, notifications }: Props) {
  const { t } = useTranslation();
  const { permission, setPermission, launchAtLogin, setLaunchAtLogin } = notifications;
  const [keyword, setKeyword] = useState("");
  const [testResult, setTestResult] = useState<string | null>(null);
  const [launchError, setLaunchError] = useState<string | null>(null);

  const failure = (e: unknown) => (String(e) === "not-bundled" ? t("notifications.launchAtLoginDev") : errorMessage(e, t));

  const changeLaunchAtLogin = (on: boolean) => {
    setLaunchError(null);
    api
      .setLaunchAtLogin(on)
      .then(() => setLaunchAtLogin(on))
      .catch((e) => setLaunchError(failure(e)));
  };

  const askPermission = () => void api.requestNotificationPermission().then(setPermission).catch(() => undefined);

  const enable = (on: boolean) => {
    onPrefs({ notifyEnabled: on });
    if (on && permission === "notDetermined") askPermission();
  };

  const addKeyword = () => {
    const k = keyword.trim();
    if (k && !prefs.notifyKeywords.some((x) => x.toLowerCase() === k.toLowerCase())) {
      onPrefs({ notifyKeywords: [...prefs.notifyKeywords, k] });
    }
    setKeyword("");
  };

  const test = () => {
    api
      .testNotification()
      .then(() => setTestResult(t("notifications.testSent")))
      .catch((e) => setTestResult(failure(e)));
  };

  return (
    <>
      <SettingRow label={t("notifications.enable")} help={t("notifications.enableHelp")}>
        <Switch label={t("notifications.enable")} checked={prefs.notifyEnabled} onChange={enable} />
      </SettingRow>
      {permission === "denied" && (
        <SettingRow label={<span className="error-text">{t("notifications.denied")}</span>}>
          <button type="button" className="button" onClick={() => void api.openNotificationSettings()}>
            {t("notifications.openSettings")}
          </button>
        </SettingRow>
      )}
      {prefs.notifyEnabled && permission === "notDetermined" && (
        <SettingRow label={<span className="error-text">{t("notifications.notDetermined")}</span>}>
          <button type="button" className="button" onClick={askPermission}>
            {t("notifications.allow")}
          </button>
        </SettingRow>
      )}

      {prefs.notifyEnabled && (
        <>
          <SettingRow label={t("notifications.inFront")}>
            <Switch label={t("notifications.inFront")} checked={prefs.notifyInFront} onChange={(notifyInFront) => onPrefs({ notifyInFront })} />
          </SettingRow>
          <SettingRow
            label={t("notifications.scope")}
            help={nothingChosen(prefs) ? <span className="error-text">{t("notifications.emptySelection")}</span> : t("notifications.scopeHelp")}
          >
            <Segmented
              label={t("notifications.scope")}
              value={prefs.notifyAll ? "all" : "some"}
              options={[
                ["all", t("notifications.scopeAll")],
                ["some", t("notifications.scopeSome")],
              ]}
              onChange={(v) => onPrefs({ notifyAll: v === "all" })}
            />
          </SettingRow>

          {!prefs.notifyAll && (
            <>
              {folders.length > 0 && (
                <Checklist
                  label={t("notifications.folders")}
                  value={prefs.notifyFolders}
                  options={folders.map((f) => [f.uid, f.name])}
                  onChange={(notifyFolders) => onPrefs({ notifyFolders })}
                />
              )}
              {feeds.length > 0 && (
                <Checklist
                  label={t("notifications.feeds")}
                  value={prefs.notifyFeeds}
                  options={feeds.map((f) => [f.url, f.title])}
                  onChange={(notifyFeeds) => onPrefs({ notifyFeeds })}
                />
              )}
              {smartFolders.length > 0 && (
                <Checklist
                  label={t("notifications.smartFolders")}
                  value={prefs.notifySmartFolders}
                  options={smartFolders.map((f) => [f.uid, f.name])}
                  onChange={(notifySmartFolders) => onPrefs({ notifySmartFolders })}
                />
              )}
              <SettingRow
                label={t("notifications.keywords")}
                help={
                  <>
                    {t("notifications.keywordsHelp")}
                    {prefs.notifyKeywords.length > 0 && (
                      <div className={styles.chips}>
                        {prefs.notifyKeywords.map((k) => (
                          <span key={k} className={styles.chip}>
                            {k}
                            <button
                              type="button"
                              aria-label={t("notifications.removeKeyword", { keyword: k })}
                              title={t("notifications.removeKeyword", { keyword: k })}
                              onClick={() => onPrefs({ notifyKeywords: prefs.notifyKeywords.filter((x) => x !== k) })}
                            >
                              <X size={12} />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </>
                }
              >
                <form
                  className={styles.addRow}
                  onSubmit={(e) => {
                    e.preventDefault();
                    addKeyword();
                  }}
                >
                  <input
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    aria-label={t("notifications.keywordPlaceholder")}
                    placeholder={t("notifications.keywordPlaceholder")}
                  />
                  <button type="submit" className="button" disabled={!keyword.trim()}>
                    {t("notifications.add")}
                  </button>
                </form>
              </SettingRow>
            </>
          )}
        </>
      )}

      <SettingRow label={t("notifications.menuBar")} help={t("notifications.menuBarHelp")}>
        <Switch label={t("notifications.menuBar")} checked={prefs.menuBar} onChange={(menuBar) => onPrefs({ menuBar })} />
      </SettingRow>
      <SettingRow
        label={t("notifications.launchAtLogin")}
        help={launchError ? <span className="error-text selectable">{launchError}</span> : t("notifications.launchAtLoginHelp")}
      >
        <Switch label={t("notifications.launchAtLogin")} checked={launchAtLogin} onChange={changeLaunchAtLogin} />
      </SettingRow>
      <SettingRow label={t("notifications.test")} help={testResult && <span className="selectable">{testResult}</span>}>
        <button type="button" className="button" onClick={test}>
          {t("notifications.testSend")}
        </button>
      </SettingRow>
    </>
  );
}
