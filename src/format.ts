import type { TFunction } from "i18next";

/** Date d'un article : relative pour les dernières 24 h, sinon jour et mois (avec l'année si ancienne). */
export function formatPublished(seconds: number, lang: string, now: number = Date.now()): string {
  const date = new Date(seconds * 1000);
  const diffMs = now - date.getTime();
  const hour = 3_600_000;
  if (diffMs >= 0 && diffMs < 24 * hour) {
    const rtf = new Intl.RelativeTimeFormat(lang, { numeric: "auto" });
    if (diffMs < hour) return rtf.format(-Math.max(1, Math.round(diffMs / 60_000)), "minute");
    return rtf.format(-Math.round(diffMs / hour), "hour");
  }
  const sameYear = date.getFullYear() === new Date(now).getFullYear();
  return date.toLocaleDateString(lang, sameYear ? { day: "numeric", month: "short" } : { day: "numeric", month: "short", year: "numeric" });
}

const KB = 1024;
const MB = KB * 1024;
const GB = MB * 1024;

/** Taille d'un fichier ou d'un dossier, dans la langue de l'interface : « 1,5 Mo » ou « 1.5 MB ». */
export function formatSize(bytes: number, t: TFunction, lang: string): string {
  const number = (value: number, digits: number) => value.toLocaleString(lang, { maximumFractionDigits: digits });
  if (bytes < MB) return t("size.kb", { value: number(Math.ceil(bytes / KB), 0) });
  if (bytes < GB) return t("size.mb", { value: number(bytes / MB, bytes < 100 * MB ? 1 : 0) });
  return t("size.gb", { value: number(bytes / GB, 1) });
}
