//! Lancement de Flux à l'ouverture de session.
//!
//! Un « agent de lancement » (fichier `.plist` dans `~/Library/LaunchAgents`) demande à macOS
//! de lancer Flux à l'ouverture de session, avec l'argument `--autostart`. Pas de dépendance
//! en plus, et ça marche même avec une signature « Sign to Run Locally ».
//!
//! - l'option est « activée » quand le fichier existe (macOS en est la seule source de vérité) ;
//! - le fichier contient le chemin de l'app : il est réécrit à chaque lancement si l'app a été
//!   déplacée ;
//! - avec l'argument `--autostart` et l'option « barre des menus », Flux démarre sans ouvrir sa
//!   fenêtre (voir `run` dans `lib.rs`) ;
//! - en développement (`tauri dev`), l'exécutable n'est pas dans une app : on refuse.

use std::path::PathBuf;

use tauri::{AppHandle, Manager};

/// Argument passé par l'agent de lancement.
pub const ARG: &str = "--autostart";

/// Flux a-t-il été lancé par l'ouverture de session ?
pub fn launched_at_login() -> bool {
    std::env::args().any(|a| a == ARG)
}

fn label(app: &AppHandle) -> String {
    // L'identifiant diffère pour la version de test (« Flux Test ») : les deux ne se marchent pas dessus.
    format!("{}.login", app.config().identifier)
}

fn plist_path(app: &AppHandle) -> Result<PathBuf, String> {
    let home = app.path().home_dir().map_err(|e| e.to_string())?;
    Ok(home.join("Library/LaunchAgents").join(format!("{}.plist", label(app))))
}

/// Chemin de l'exécutable, seulement s'il est dans une app (`Flux.app/Contents/MacOS/…`).
fn bundled_exe() -> Result<String, String> {
    let exe = std::env::current_exe().map_err(|e| e.to_string())?;
    let exe = exe.to_string_lossy().into_owned();
    if exe.contains(".app/Contents/MacOS/") {
        Ok(exe)
    } else {
        Err("not-bundled".to_string())
    }
}

fn xml_escape(text: &str) -> String {
    text.replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;")
}

fn write_plist(app: &AppHandle) -> Result<(), String> {
    let exe = bundled_exe()?;
    let path = plist_path(app)?;
    let content = format!(
        r#"<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>Label</key>
	<string>{label}</string>
	<key>ProgramArguments</key>
	<array>
		<string>{exe}</string>
		<string>{ARG}</string>
	</array>
	<key>RunAtLoad</key>
	<true/>
</dict>
</plist>
"#,
        label = xml_escape(&label(app)),
        exe = xml_escape(&exe),
    );
    if let Some(dir) = path.parent() {
        std::fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    }
    std::fs::write(&path, content).map_err(|e| e.to_string())
}

/// L'option est-elle activée ?
pub fn enabled(app: &AppHandle) -> bool {
    plist_path(app).is_ok_and(|p| p.exists())
}

/// Active ou désactive le lancement à l'ouverture de session.
pub fn set(app: &AppHandle, on: bool) -> Result<(), String> {
    if on {
        return write_plist(app);
    }
    match std::fs::remove_file(plist_path(app)?) {
        Ok(()) => Ok(()),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(()),
        Err(e) => Err(e.to_string()),
    }
}

/// Au lancement : si l'option est activée, remet le chemin de l'app à jour (app déplacée, mise à jour).
pub fn refresh(app: &AppHandle) {
    if enabled(app) {
        if let Err(e) = write_plist(app) {
            if e != "not-bundled" {
                eprintln!("lancement à l'ouverture de session : {e}");
            }
        }
    }
}
