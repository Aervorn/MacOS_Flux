//! Icône du Dock : claire ou sombre selon l'apparence de macOS.
//!
//! macOS ne choisit pas tout seul : une icône `.icns` reste la même en mode sombre. Tant que
//! Flux tourne, on change donc l'image du Dock à la main (`NSApplication.applicationIconImage`)
//! quand l'apparence change. En mode clair, on rend la main à l'icône de l'app.
//!
//! L'apparence est lue directement sur `NSApplication.effectiveAppearance`, et revérifiée toutes
//! les deux secondes : l'évènement de thème de la fenêtre (`ThemeChanged`) ne suffisait pas.
//!
//! Limite : l'icône d'une app qui ne tourne pas (épinglée dans le Dock) reste celle du bundle,
//! donc claire. Seule une icône Icon Composer (macOS 26) pourrait y changer toute seule.

use tauri::AppHandle;

/// Variante sombre (voir `Design/make_icon_dark.py`).
#[cfg(target_os = "macos")]
const DARK: &[u8] = include_bytes!("../icons/dock-dark.png");

#[cfg(target_os = "macos")]
mod apple {
    use std::ffi::c_void;
    use std::sync::atomic::{AtomicI8, Ordering};

    use objc2::msg_send;
    use objc2::rc::{Allocated, Retained};
    use objc2::runtime::{AnyClass, AnyObject};
    use objc2_foundation::NSString;

    /// Dernier état appliqué : -1 inconnu, 0 clair, 1 sombre.
    static APPLIED: AtomicI8 = AtomicI8::new(-1);

    pub fn forget() {
        APPLIED.store(-1, Ordering::SeqCst);
    }

    /// Le Mac est-il en mode sombre ? (apparence réelle de l'app)
    fn is_dark(app: &AnyObject) -> Option<bool> {
        let appearance: Option<Retained<AnyObject>> = unsafe { msg_send![app, effectiveAppearance] };
        let appearance = appearance?;
        let name: Option<Retained<NSString>> = unsafe { msg_send![&*appearance, name] };
        Some(name?.to_string().contains("Dark"))
    }

    /// Met le Dock en accord avec l'apparence, si elle a changé depuis la dernière fois.
    /// À appeler sur le fil principal.
    pub fn sync() {
        let Some(app_class) = AnyClass::get(c"NSApplication") else { return };
        let app: *mut AnyObject = unsafe { msg_send![app_class, sharedApplication] };
        // SAFETY : NSApplication partagée, valide pendant toute la vie de l'app.
        let Some(app) = (unsafe { app.as_ref() }) else { return };
        let Some(dark) = is_dark(app) else { return };
        if APPLIED.swap(dark as i8, Ordering::SeqCst) == dark as i8 {
            return;
        }
        if !dark {
            // Retour à l'icône de l'app
            let none: Option<&AnyObject> = None;
            unsafe {
                let _: () = msg_send![app, setApplicationIconImage: none];
            }
            return;
        }
        let (Some(data_class), Some(image_class)) = (AnyClass::get(c"NSData"), AnyClass::get(c"NSImage")) else {
            return;
        };
        unsafe {
            // NSData copie les octets : `DARK` n'a pas besoin de vivre plus longtemps que l'appel.
            let data: Retained<AnyObject> =
                msg_send![data_class, dataWithBytes: super::DARK.as_ptr().cast::<c_void>(), length: super::DARK.len()];
            let allocated: Allocated<AnyObject> = msg_send![image_class, alloc];
            let image: Option<Retained<AnyObject>> = msg_send![allocated, initWithData: &*data];
            match image {
                Some(image) => {
                    let _: () = msg_send![app, setApplicationIconImage: &*image];
                }
                // Image illisible : on retentera au prochain passage
                None => forget(),
            }
        }
    }
}

/// Lance la surveillance de l'apparence (un contrôle toutes les 2 secondes).
pub fn start(app: &AppHandle) {
    #[cfg(target_os = "macos")]
    {
        let handle = app.clone();
        std::thread::spawn(move || loop {
            let _ = handle.run_on_main_thread(apple::sync);
            std::thread::sleep(std::time::Duration::from_secs(2));
        });
    }
    #[cfg(not(target_os = "macos"))]
    let _ = app;
}

/// Réapplique l'icône tout de suite (retour du Dock après un passage dans la barre des menus, changement de thème).
pub fn refresh(app: &AppHandle) {
    #[cfg(target_os = "macos")]
    {
        apple::forget();
        let _ = app.run_on_main_thread(apple::sync);
    }
    #[cfg(not(target_os = "macos"))]
    let _ = app;
}
