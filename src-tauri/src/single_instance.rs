//! Une seule instance de Flux à la fois.
//!
//! Au démarrage, l'agent de lancement (voir `autostart`) et la réouverture des apps de macOS
//! peuvent lancer Flux chacun de leur côté : deux Flux, deux icônes dans la barre des menus.
//! Tauri n'empêche pas ça tout seul. Ici, une instance qui en trouve une autre déjà lancée avec le
//! même identifiant, et plus ancienne (numéro de processus plus petit), s'arrête. Quand deux
//! instances démarrent en même temps, une seule s'arrête : celle qui a le plus grand numéro.

/// Une autre instance de l'app (même identifiant), plus ancienne que celle-ci, tourne-t-elle déjà ?
#[cfg(target_os = "macos")]
pub fn older_instance_running(bundle_id: &str) -> bool {
    use objc2::msg_send;
    use objc2::rc::Retained;
    use objc2::runtime::{AnyClass, AnyObject};
    use objc2_foundation::NSString;

    let Some(class) = AnyClass::get(c"NSRunningApplication") else { return false };
    let id = NSString::from_str(bundle_id);
    let apps: Option<Retained<AnyObject>> = unsafe { msg_send![class, runningApplicationsWithBundleIdentifier: &*id] };
    let Some(apps) = apps else { return false };
    let count: usize = unsafe { msg_send![&*apps, count] };
    let me = std::process::id() as i32;
    (0..count).any(|i| {
        let other: *mut AnyObject = unsafe { msg_send![&*apps, objectAtIndex: i] };
        // SAFETY : objet de la liste, valide tant que `apps` l'est.
        let Some(other) = (unsafe { other.as_ref() }) else { return false };
        let pid: i32 = unsafe { msg_send![other, processIdentifier] };
        pid != me && pid < me
    })
}

#[cfg(not(target_os = "macos"))]
pub fn older_instance_running(_bundle_id: &str) -> bool {
    false
}
