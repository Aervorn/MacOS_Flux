import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Code2, LaptopMinimalCheck } from "lucide-react";
import { api } from "../api";
import icon from "../assets/app-icon.png";
import styles from "./AboutDialog.module.css";

const REPOSITORY = "https://github.com/Aervorn/MacOS_Flux";
const READABILITY = "https://github.com/mozilla/readability";

/** Fenêtre « À propos », reprise de celle de l'app Swift. */
export default function AboutDialog({ version, onClose }: { version: string | null; onClose: () => void }) {
  const { t } = useTranslation();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const link = (url: string, label: string) => (
    <a
      href={url}
      onClick={(e) => {
        e.preventDefault();
        api.openUrl(url).catch(() => undefined);
      }}
    >
      {label}
    </a>
  );

  return (
    <div className={styles.backdrop} onMouseDown={onClose}>
      <div className="dialog about-dialog" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label={t("about.title")}>
        <img src={icon} alt="" className="about-icon" draggable={false} />
        <h2>Flux</h2>
        {version && <p className="about-version selectable">{t("about.version", { version })}</p>}
        <p className="about-pitch">{t("about.tagline")}</p>
        <div className="about-local">
          <strong>
            <LaptopMinimalCheck size={14} /> {t("about.localTitle")}
          </strong>
          <span>{t("about.localText")}</span>
        </div>
        <div className="about-credits">
          <span>{t("about.credits")}</span>
          <span>
            {t("about.extraction")} {link(READABILITY, "Readability.js")} {t("about.license")}
          </span>
        </div>
        <button className="about-link" onClick={() => api.openUrl(REPOSITORY).catch(() => undefined)}>
          <Code2 size={13} /> {t("about.source")}
        </button>
      </div>
    </div>
  );
}
