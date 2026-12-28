import type { TFunction } from "i18next";

/** `flux:<code>` ou `flux:<code>|<détail technique>` (voir `crates/flux-core/src/error.rs`). */
const CODE = /^flux:([a-z_]+)(?:\|([\s\S]*))?$/;

/**
 * Texte d'une erreur. Le cœur Rust n'envoie que des codes (`feed:not_a_feed`, `flux:db|…`,
 * `icloud_permission`), traduits ici ; tout autre texte est affiché tel quel.
 */
export function errorMessage(error: unknown, t: TFunction): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw === "feed:invalid_url") return t("errors.invalidUrl");
  if (raw === "feed:not_a_feed") return t("errors.notAFeed");
  if (raw === "feed:already_exists") return t("errors.alreadyExists");
  if (raw === "icloud_unavailable") return t("sync.icloudUnavailable");
  if (raw === "icloud_permission") return t("sync.permission");
  const http = /^feed:http:(\d+)$/.exec(raw);
  if (http) return t("errors.http", { code: http[1] });
  const code = CODE.exec(raw);
  if (code) return t(`errors.codes.${code[1]}`, { detail: code[2] ?? "", defaultValue: raw });
  return raw;
}
