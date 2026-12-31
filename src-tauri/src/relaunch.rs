//! Relance après une mise à jour, au premier plan.
//!
//! Tauri relance l'app avec `open -n -g` : `-g` la laisse derrière les autres fenêtres. Ici, la même commande sans
//! `-g`, juste avant que Tauri ne le fasse. Si elle échoue, on ne quitte pas : Tauri relance l'app à sa façon.

use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::atomic::{AtomicBool, Ordering};

use tauri::{AppHandle, Manager, RESTART_EXIT_CODE};

/// La sortie en cours est une relance (plugin `process`), pas un ⌘Q
static RELAUNCHING: AtomicBool = AtomicBool::new(false);

/// `RunEvent::ExitRequested` : retient si c'est une relance
pub fn exit_requested(code: Option<i32>) {
    RELAUNCHING.store(code == Some(RESTART_EXIT_CODE), Ordering::Relaxed);
}

/// `RunEvent::Exit`, une fois tout enregistré : rouvre l'app au premier plan et termine celle-ci
pub fn on_exit(app: &AppHandle) {
    if !cfg!(target_os = "macos") || !RELAUNCHING.load(Ordering::Relaxed) {
        return;
    }
    let Some(bundle) = tauri::process::current_binary(&app.env())
        .ok()
        .and_then(|p| bundle_of(&p))
    else {
        return;
    };
    app.cleanup_before_exit();
    match Command::new("/usr/bin/open")
        .arg("-n")
        .arg(&bundle)
        .stdin(Stdio::null())
        .output()
    {
        Ok(output) if output.status.success() => std::process::exit(0),
        Ok(output) => {
            let error = String::from_utf8_lossy(&output.stderr);
            eprintln!("Relance : {}", error.trim());
        }
        Err(e) => eprintln!("Relance : {e}"),
    }
}

/// `…/X.app` d'après `…/X.app/Contents/MacOS/x` (`None` : lancée hors d'une app, `tauri dev`)
fn bundle_of(binary: &Path) -> Option<PathBuf> {
    let macos = binary.parent().filter(|p| p.ends_with("Contents/MacOS"))?;
    macos.parent()?.parent().map(Path::to_path_buf)
}

#[cfg(test)]
mod tests {
    use super::bundle_of;
    use std::path::{Path, PathBuf};

    #[test]
    fn the_bundle_is_found_from_the_binary() {
        assert_eq!(
            bundle_of(Path::new("/Applications/X.app/Contents/MacOS/x")),
            Some(PathBuf::from("/Applications/X.app"))
        );
        assert_eq!(bundle_of(Path::new("/x/target/debug/x")), None);
    }
}
