import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Trash2 } from "lucide-react";
import { Checklist, Segmented, SettingRow, SettingsGroup, Switch } from "aervorn-ui";
import { api } from "../api";
import type { FilterInput, FilterRule, SidebarFeed, SmartFolder } from "../api";
import { errorMessage } from "../errors";
import { ConfirmDialog } from "./Dialogs";
import SmartFolderDialog from "./SmartFolderDialog";

/** Règles et dossiers intelligents. À appeler hors de la section : son résumé en a besoin quand elle est repliée. */
export function useFilters() {
  const { t } = useTranslation();
  const [rules, setRules] = useState<FilterRule[] | null>(null);
  const [smartFolders, setSmartFolders] = useState<SmartFolder[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    api.filters().then(setRules).catch((e) => setError(errorMessage(e, t)));
    api.smartFolders().then(setSmartFolders).catch((e) => setError(errorMessage(e, t)));
  }, [t]);
  useEffect(load, [load]);

  const summary = rules && smartFolders && `${t("filters.rules", { count: rules.length })} · ${t("smart.folders", { count: smartFolders.length })}`;
  return { rules: rules ?? [], smartFolders: smartFolders ?? [], error, setError, load, summary };
}

interface Props {
  filters: ReturnType<typeof useFilters>;
  feeds: SidebarFeed[];
  /** Appelé après chaque modification (compteurs et liste à recharger). */
  onChanged: () => void;
  /** Prévient quand un formulaire ou une confirmation s'ouvre ou se ferme (Échap les ferme d'abord). */
  onEditingChange?: (editing: boolean) => void;
}

const EMPTY: FilterInput = { keyword: "", wholeWord: true, action: "hide", feedUrls: [] };

/** Gestion des règles de filtres : liste, puis formulaire d'ajout ou de modification. */
export default function FiltersPanel({ filters, feeds, onChanged, onEditingChange }: Props) {
  const { t } = useTranslation();
  const { rules, smartFolders, error, setError, load } = filters;
  const [editing, setEditing] = useState<{ uid: string | null; form: FilterInput } | null>(null);
  const [preview, setPreview] = useState<number | null>(null);
  /** Dossier intelligent en cours de création (uid null) ou de modification. */
  const [smartEditing, setSmartEditing] = useState<{ uid: string | null } | null>(null);
  /** Suppression à confirmer (règle ou dossier intelligent). */
  const [deleting, setDeleting] = useState<{ title: string; message: string; job: () => Promise<void> } | null>(null);

  useEffect(() => {
    onEditingChange?.(editing !== null || smartEditing !== null || deleting !== null);
  }, [editing, smartEditing, deleting, onEditingChange]);
  // Section repliée pendant une modification : le formulaire disparaît, Échap doit de nouveau fermer les réglages
  useEffect(() => () => onEditingChange?.(false), [onEditingChange]);

  useEffect(() => {
    if (!editing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setEditing(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editing]);

  // Aperçu : combien d'articles la règle toucherait.
  const form = editing?.form;
  useEffect(() => {
    if (!form || !form.keyword.trim()) {
      setPreview(null);
      return;
    }
    let cancelled = false;
    const id = setTimeout(() => {
      api
        .previewFilter(form.keyword, form.wholeWord, form.feedUrls)
        .then((n) => !cancelled && setPreview(n))
        .catch(() => undefined);
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
  }, [form]);

  const feedName = (url: string) => feeds.find((f) => f.url === url)?.title ?? url;
  const scope = (rule: FilterRule) => {
    if (rule.feedUrls.length === 0) return t("filters.allFeeds");
    if (rule.feedUrls.length <= 2) return rule.feedUrls.map(feedName).join(", ");
    return t("filters.someFeeds", { count: rule.feedUrls.length });
  };

  const run = async (job: () => Promise<void>) => {
    setError(null);
    try {
      await job();
      load();
      onChanged();
    } catch (e) {
      setError(errorMessage(e, t));
    }
  };

  const save = () =>
    editing &&
    run(async () => {
      const { uid, form } = editing;
      if (uid) await api.updateFilter(uid, form);
      else await api.addFilter(form);
      setEditing(null);
    });

  const patch = (change: Partial<FilterInput>) =>
    setEditing((cur) => (cur ? { ...cur, form: { ...cur.form, ...change } } : cur));

  const actions = (name: string, onEdit: () => void, onDelete: () => void) => (
    <>
      <button type="button" className="button" aria-label={`${t("filters.edit")} : ${name}`} onClick={onEdit}>
        {t("filters.edit")}
      </button>
      <button type="button" className="button" title={t("filters.delete")} aria-label={`${t("filters.delete")} : ${name}`} onClick={onDelete}>
        <Trash2 size={14} />
      </button>
    </>
  );
  const errorRow = error && <SettingRow label={<span className="error-text selectable">{error}</span>} />;

  if (editing && form) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (form.keyword.trim()) void save();
        }}
      >
        <SettingRow label={t("filters.keyword")} help={t("filters.keywordHelp")}>
          <input
            autoFocus
            value={form.keyword}
            onChange={(e) => patch({ keyword: e.target.value })}
            aria-label={t("filters.keyword")}
            spellCheck={false}
          />
        </SettingRow>
        <SettingRow label={t("filters.wholeWord")}>
          <Switch label={t("filters.wholeWord")} checked={form.wholeWord} onChange={(wholeWord) => patch({ wholeWord })} />
        </SettingRow>
        <SettingRow label={t("filters.action")}>
          <Segmented
            label={t("filters.action")}
            value={form.action}
            options={[
              ["hide", t("filters.hide")],
              ["markRead", t("filters.markRead")],
            ]}
            onChange={(action) => patch({ action })}
          />
        </SettingRow>
        <Checklist
          label={`${t("filters.feeds")} : ${form.feedUrls.length === 0 ? t("filters.allFeeds") : t("filters.someFeeds", { count: form.feedUrls.length })}`}
          value={form.feedUrls}
          options={feeds.map((feed) => [feed.url, feed.title])}
          onChange={(feedUrls) => patch({ feedUrls })}
        />
        {errorRow}
        <SettingRow label={preview !== null && <span className="muted">{t("filters.preview", { count: preview })}</span>}>
          <button type="button" className="button" onClick={() => setEditing(null)}>
            {t("filters.back")}
          </button>
          <button type="submit" className="button primary" disabled={!form.keyword.trim()}>
            {editing.uid ? t("filters.save") : t("filters.create")}
          </button>
        </SettingRow>
      </form>
    );
  }

  return (
    <>
      <SettingsGroup title={t("filters.exclusionTitle")} />
      {rules.map((rule) => (
        <SettingRow
          key={rule.uid}
          label={rule.keyword}
          help={[
            t(rule.action === "hide" ? "filters.hide" : "filters.markRead"),
            rule.wholeWord ? t("filters.wholeWord") : null,
            scope(rule),
            t("filters.matches", { count: rule.matchCount }),
          ]
            .filter(Boolean)
            .join(" · ")}
        >
          {actions(
            rule.keyword,
            () =>
              setEditing({
                uid: rule.uid,
                form: { keyword: rule.keyword, wholeWord: rule.wholeWord, action: rule.action, feedUrls: rule.feedUrls },
              }),
            () =>
              setDeleting({
                title: t("filters.deleteTitle", { name: rule.keyword }),
                message: t(rule.action === "hide" ? "filters.deleteBody" : "filters.deleteReadBody"),
                job: () => api.deleteFilter(rule.uid),
              }),
          )}
        </SettingRow>
      ))}
      <SettingRow label={rules.length === 0 ? t("filters.rules", { count: 0 }) : t("filters.new")} help={t("filters.footer")}>
        <button type="button" className="button" onClick={() => setEditing({ uid: null, form: EMPTY })}>
          {t("filters.add")}
        </button>
      </SettingRow>

      <SettingsGroup title={t("smart.sectionTitle")} />
      {smartFolders.map((folder) => (
        <SettingRow
          key={folder.uid}
          label={folder.name}
          help={[folder.keywords.join(", "), folder.wholeWord ? t("filters.wholeWord") : null, t("smart.articles", { count: folder.articleCount })]
            .filter(Boolean)
            .join(" · ")}
        >
          {actions(
            folder.name,
            () => setSmartEditing({ uid: folder.uid }),
            () =>
              setDeleting({
                title: t("dialogs.deleteSmartFolderTitle", { name: folder.name }),
                message: t("dialogs.deleteSmartFolderBody"),
                job: () => api.deleteSmartFolder(folder.uid),
              }),
          )}
        </SettingRow>
      ))}
      <SettingRow label={smartFolders.length === 0 ? t("smart.folders", { count: 0 }) : t("smart.newTitle")} help={t("smart.footer")}>
        <button type="button" className="button" onClick={() => setSmartEditing({ uid: null })}>
          {t("smart.add")}
        </button>
      </SettingRow>
      {errorRow}

      {smartEditing && (
        <SmartFolderDialog
          uid={smartEditing.uid}
          onSaved={() => {
            setSmartEditing(null);
            load();
            onChanged();
          }}
          onClose={() => setSmartEditing(null)}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title={deleting.title}
          message={deleting.message}
          confirmLabel={t("dialogs.delete")}
          onConfirm={() => void run(deleting.job)}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
