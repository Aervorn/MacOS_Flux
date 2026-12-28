import styles from "./SettingsControls.module.css";

interface Props<T extends string | number> {
  value: T;
  options: { value: T; label: string }[];
  onPick: (value: T) => void;
  label?: string;
}

/** Choix exclusif entre quelques boutons : le sélecteur `.segmented` d'aervorn-ui, étiré sur la largeur de la carte. */
export default function Segmented<T extends string | number>({ value, options, onPick, label }: Props<T>) {
  return (
    <div className={`segmented ${styles.fill}`} role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          aria-pressed={o.value === value}
          className={o.value === value ? "selected" : undefined}
          onClick={() => onPick(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
