import { notesFor, parseNotes } from "aervorn-ui";
import styles from "./UpdateNotes.module.css";

/** Notes de version d'une mise à jour, dans la langue de l'interface (format partagé par les 5 apps). */
export function UpdateNotes({ notes, lang, title }: { notes: string | null | undefined; lang: string; title: string }) {
  const blocks = parseNotes(notesFor(notes ?? "", lang.slice(0, 2)));
  if (blocks.length === 0) return null;
  return (
    <div className={styles.notes}>
      <p className={styles.title}>{title}</p>
      <ul>
        {blocks.map((b, i) => (
          <li key={i} className={b.kind === "item" ? undefined : styles.plain}>
            {b.parts.map((part, j) =>
              part.bold ? <strong key={j}>{part.text}</strong> : part.code ? <code key={j}>{part.text}</code> : <span key={j}>{part.text}</span>,
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
