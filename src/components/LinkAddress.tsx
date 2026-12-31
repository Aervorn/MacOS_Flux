import { useEffect, useState, type RefObject } from "react";
import { addressAt, splitAddress } from "../reader/link";
import styles from "./LinkAddress.module.css";

/** Un lien atteint au clavier peut faire défiler l'article pour se montrer : ce défilement-là ne masque pas l'étiquette. */
const FOCUS_SCROLL_MS = 200;

interface Props {
  /** Corps de l'article. */
  body: RefObject<HTMLElement | null>;
  /** Zone qui défile. */
  scroll: RefObject<HTMLElement | null>;
}

/** Adresse du lien survolé, ou atteint au clavier, en bas à gauche de l'article. À remonter (`key`) quand le corps change. */
export default function LinkAddress({ body, scroll }: Props) {
  // Séparés : l'article qui défile sous une souris immobile change le lien survolé, pas celui atteint au clavier
  const [hovered, setHovered] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const address = hovered ?? focused;

  useEffect(() => {
    const content = body.current;
    const scroller = scroll.current;
    if (!content || !scroller) return;
    let focusedAt = -Infinity;
    const onOver = (e: MouseEvent) => setHovered(addressAt(e.target));
    const onLeave = () => setHovered(null);
    const onBlur = () => setFocused(null);
    const onFocus = (e: FocusEvent) => {
      // Un clic donne aussi le focus : seul le clavier compte ici
      if (!(e.target as Element).matches(":focus-visible")) return;
      focusedAt = performance.now();
      setFocused(addressAt(e.target));
    };
    const onScroll = () => {
      setHovered(null);
      if (performance.now() - focusedAt > FOCUS_SCROLL_MS) setFocused(null);
    };
    content.addEventListener("mouseover", onOver);
    content.addEventListener("mouseleave", onLeave);
    content.addEventListener("focusin", onFocus);
    content.addEventListener("focusout", onBlur);
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      content.removeEventListener("mouseover", onOver);
      content.removeEventListener("mouseleave", onLeave);
      content.removeEventListener("focusin", onFocus);
      content.removeEventListener("focusout", onBlur);
      scroller.removeEventListener("scroll", onScroll);
    };
  }, [body, scroll]);

  if (!address) return null;
  const { before, host, after } = splitAddress(address);
  // Un identifiant avant le domaine peut être long : lui se coupe, contrairement à « https:// »
  const login = before.includes("@");
  return (
    <div className={styles.label} data-noprint aria-hidden="true">
      {login && <span className={styles.before}>{before}</span>}
      {host && (
        <span className={styles.host}>
          {!login && before}
          <strong>{host}</strong>
        </span>
      )}
      {after && <span className={styles.after}>{after}</span>}
    </div>
  );
}
