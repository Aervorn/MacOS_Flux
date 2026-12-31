//! Une seule instance de Flux à la fois.
//!
//! Au démarrage, l'agent de lancement (voir `autostart`) et la réouverture des apps de macOS
//! peuvent lancer Flux chacun de leur côté : deux Flux, deux icônes dans la barre des menus.
//! Tauri n'empêche pas ça tout seul. Ici, une instance qui en trouve une autre déjà lancée avec le
//! même identifiant, et plus ancienne (numéro de processus plus petit), s'arrête. Quand deux
//! instances démarrent en même temps, une seule s'arrête : celle qui a le plus grand numéro.
//!
//! Une relance (mise à jour, restauration d'une sauvegarde) ressemble à ce cas : l'ancienne instance
//! ouvre la nouvelle, puis se termine un instant après. La nouvelle lui en laisse donc le temps, sinon
//! les deux s'arrêteraient et Flux ne reviendrait pas.

use std::time::{Duration, Instant};

/// Temps laissé à l'ancienne instance pour se terminer. Une relance n'en demande qu'une fraction.
const RELAUNCH_WAIT: Duration = Duration::from_secs(10);

/// À appeler avant de créer l'app : attend la fin d'une instance plus ancienne, sans rien afficher.
/// Renvoie `true` si elle tourne toujours après ce délai : Flux est déjà ouvert, il faut s'arrêter.
pub fn still_running_after_wait(bundle_id: &str) -> bool {
    let older = older_instances(bundle_id);
    if older.is_empty() {
        return false;
    }
    eprintln!("Flux est déjà ouvert : attente de sa fermeture ({} s au plus)", RELAUNCH_WAIT.as_secs());
    !wait_until(RELAUNCH_WAIT, || !older.iter().any(|pid| is_alive(*pid)))
}

/// Une autre instance de l'app (même identifiant), plus ancienne que celle-ci, tourne-t-elle déjà ?
pub fn older_instance_running(bundle_id: &str) -> bool {
    !older_instances(bundle_id).is_empty()
}

/// Attend que `done` soit vrai. Renvoie `false` si le délai est dépassé avant.
fn wait_until(limit: Duration, done: impl Fn() -> bool) -> bool {
    let start = Instant::now();
    while !done() {
        if start.elapsed() >= limit {
            return false;
        }
        std::thread::sleep(Duration::from_millis(50));
    }
    true
}

/// Le processus existe-t-il encore ? Demandé au système : la liste de macOS (`NSRunningApplication`)
/// peut garder un instant une app qui vient de se terminer.
#[cfg(unix)]
fn is_alive(pid: i32) -> bool {
    extern "C" {
        fn kill(pid: i32, signal: i32) -> i32;
    }
    /// « Processus inconnu »
    const ESRCH: i32 = 3;
    // SAFETY : le signal 0 n'envoie rien, il vérifie seulement que le processus existe.
    let found = unsafe { kill(pid, 0) } == 0;
    found || std::io::Error::last_os_error().raw_os_error() != Some(ESRCH)
}

#[cfg(not(unix))]
fn is_alive(_pid: i32) -> bool {
    false
}

/// Numéros de processus des instances plus anciennes, encore en vie.
#[cfg(target_os = "macos")]
fn older_instances(bundle_id: &str) -> Vec<i32> {
    use objc2::msg_send;
    use objc2::rc::Retained;
    use objc2::runtime::{AnyClass, AnyObject};
    use objc2_foundation::NSString;

    let Some(class) = AnyClass::get(c"NSRunningApplication") else { return Vec::new() };
    let id = NSString::from_str(bundle_id);
    let apps: Option<Retained<AnyObject>> = unsafe { msg_send![class, runningApplicationsWithBundleIdentifier: &*id] };
    let Some(apps) = apps else { return Vec::new() };
    let count: usize = unsafe { msg_send![&*apps, count] };
    let me = std::process::id() as i32;
    (0..count)
        .filter_map(|i| {
            let other: *mut AnyObject = unsafe { msg_send![&*apps, objectAtIndex: i] };
            // SAFETY : objet de la liste, valide tant que `apps` l'est.
            let other = unsafe { other.as_ref() }?;
            let pid: i32 = unsafe { msg_send![other, processIdentifier] };
            // -1 : app déjà terminée
            (pid > 0 && pid < me && is_alive(pid)).then_some(pid)
        })
        .collect()
}

#[cfg(not(target_os = "macos"))]
fn older_instances(_bundle_id: &str) -> Vec<i32> {
    Vec::new()
}

#[cfg(all(test, unix))]
mod tests {
    use super::{is_alive, wait_until};
    use std::process::Command;
    use std::time::Duration;

    #[test]
    fn a_process_that_ends_is_waited_for() {
        let mut child = Command::new("/bin/sleep").arg("0.3").spawn().unwrap();
        let pid = child.id() as i32;
        assert!(is_alive(pid));
        // Comme launchd pour une app : un processus terminé n'existe plus qu'une fois récupéré
        let reaper = std::thread::spawn(move || child.wait());
        assert!(wait_until(Duration::from_secs(5), || !is_alive(pid)));
        reaper.join().unwrap().unwrap();
    }

    #[test]
    fn a_process_that_stays_is_not_waited_for_forever() {
        let me = std::process::id() as i32;
        assert!(!wait_until(Duration::from_millis(120), || !is_alive(me)));
    }
}
