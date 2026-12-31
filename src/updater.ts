import { getIdentifier, getVersion } from "@tauri-apps/api/app";
import { relaunch } from "@tauri-apps/plugin-process";
import { check } from "@tauri-apps/plugin-updater";
import { createUpdater, pluginBackend } from "aervorn-ui";
import i18n from "./i18n";

/** Mises à jour : logique, textes et interface viennent d'aervorn-ui. `start()` n'est appelé que par la fenêtre principale. */
export const updater = createUpdater({
  name: "Flux",
  backend: pluginBackend(check, relaunch),
  version: getVersion,
  identifier: getIdentifier,
  // `tauri build --debug` construit la page comme pour une version publiée : c'est Tauri qui dit que c'est un essai
  dev: import.meta.env.DEV || import.meta.env.TAURI_ENV_DEBUG === "true",
  language: () => i18n.language,
});
