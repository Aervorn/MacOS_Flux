import styles from "./Keys.module.css";

// Raccourci clavier dessiné en touches séparées : « ⌘K » → ⌘ K, « ⇧⌘N » → ⇧ ⌘ N (même composant que Nuvora et Glypho).
// Un mot (« esc », « tab ») reste une seule touche.

const MODIFIERS = new Set(["⌘", "⇧", "⌥", "⌃"]);

export function Keys({ combo, className }: { combo: string; className?: string }) {
  const chars = [...combo];
  const keys = chars.some((c) => MODIFIERS.has(c)) ? chars : [combo];
  return (
    <span className={`${styles.keys}${className ? ` ${className}` : ""}`}>
      {keys.map((key, i) => (
        <kbd key={i} className={styles.keycap}>
          {key}
        </kbd>
      ))}
    </span>
  );
}
