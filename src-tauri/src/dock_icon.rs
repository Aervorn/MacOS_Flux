//! Icône du Dock : claire ou sombre selon l'apparence de macOS.
//!
//! macOS ne choisit pas tout seul : une icône `.icns` reste la même en mode sombre. Tant que
//! Flux tourne, on change donc l'image du Dock à la main (`NSApplication.applicationIconImage`)
//! chaque fois que l'apparence change. En mode clair, on rend la main à l'icône de l'app.
//!
//! Limite : l'icône d'une app qui ne tourne pas (épinglée dans le Dock) reste celle du bundle,
//! donc claire. Seule une icône Icon Composer (macOS 26) pourrait y changer toute seule.

use tauri::{AppHandle, Manager, Theme};

/// Variante sombre (voir `Design/make_icon_dark.py`).
#[cfg(target_os = "macos")]
const DARK: &[u8] = include_bytes!("../icons/dock-dark.png");

#[cfg(target_os = "macos")]
mod apple {
    use std::ffi::c_void;

    use objc2::msg_send;
    use objc2::rc::{Allocated, Retained};
    use objc2::runtime::{AnyClass, AnyObject};

    /// `Some(png)` : affiche cette image dans le Dock ; `None` : rétablit l'icône de l'app.
    /// À appeler sur le fil principal.
    pub fn set(png: Option<&[u8]>) {
        let Some(app_class) = AnyClass::get(c"NSApplication") else { return };
        let app: *mut AnyObject = unsafe { msg_send![app_class, sharedApplication] };
        // SAFETY : NSApplication partagée, valide pendant toute la vie de l'app.
        let Some(app) = (unsafe { app.as_ref() }) else { return };
        let Some(png) = png else {
            let none: Option<&AnyObject> = None;
            unsafe {
                let _: () = msg_send![app, setApplicationIconImage: none];
            }
            return;
        };
        let (Some(data_class), Some(image_class)) = (AnyClass::get(c"NSData"), AnyClass::get(c"NSImage")) else {
            return;
        };
        unsafe {
            // NSData copie les octets : `png` n'a pas besoin de vivre plus longtemps que l'appel.
            let data: Retained<AnyObject> =
                msg_send![data_class, dataWithBytes: png.as_ptr().cast::<c_void>(), length: png.len()];
            let allocated: Allocated<AnyObject> = msg_send![image_class, alloc];
            let image: Option<Retained<AnyObject>> = msg_send![allocated, initWithData: &*data];
            if let Some(image) = image {
                let _: () = msg_send![app, setApplicationIconImage: &*image];
            }
        }
    }
}

/// Applique l'icône qui va avec `theme`.
pub fn apply(app: &AppHandle, theme: Theme) {
    #[cfg(target_os = "macos")]
    {
        let dark = theme == Theme::Dark;
        let _ = app.run_on_main_thread(move || apple::set(if dark { Some(DARK) } else { None }));
    }
    #[cfg(not(target_os = "macos"))]
    let _ = (app, theme);
}

/// Applique l'icône qui va avec l'apparence actuelle de macOS (celle de la fenêtre principale).
pub fn apply_current(app: &AppHandle) {
    if let Some(theme) = app.get_webview_window("main").and_then(|w| w.theme().ok()) {
        apply(app, theme);
    }
}
