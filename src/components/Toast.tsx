import { useEffect, useSyncExternalStore } from "react";
import styles from "./Toast.module.css";

// Toast : une confirmation brève, en bas au centre, qui disparaît seule (même module dans les 5 apps).
// Les erreurs liées à une vue restent en bandeau dans la vue ; une boîte n'est réservée qu'aux suppressions.

type Listener = () => void;
let current: { id: number; text: string } | null = null;
let counter = 0;
const listeners = new Set<Listener>();

export function showToast(text: string) {
  current = { id: ++counter, text };
  listeners.forEach((l) => l());
}

const subscribe = (l: Listener) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function Toaster() {
  const toast = useSyncExternalStore(subscribe, () => current);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      if (current?.id === toast.id) {
        current = null;
        listeners.forEach((l) => l());
      }
    }, Math.max(3200, toast.text.length * 60));
    return () => window.clearTimeout(timer);
  }, [toast]);
  return toast ? (
    <div className={styles.toast} role="status">
      {toast.text}
    </div>
  ) : null;
}
