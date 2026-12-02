//! Petite fenêtre des derniers articles, ouverte par un clic sur l'icône de la barre des menus.
//!
//! - clic gauche : ouvre (ou referme) la fenêtre, placée sous l'icône ;
//! - double-clic : ouvre Flux (macOS ne signale pas les double-clics sur une icône de la barre
//!   des menus : on les reconnaît ici, d'après le délai de double-clic réglé dans macOS) ;
//! - clic droit : le menu habituel (voir `notifications::setup_tray`).
//!
//! La fenêtre est créée au premier clic seulement (pas de seconde WebView en mémoire pour ceux
//! qui ne s'en servent pas), puis gardée et simplement masquée. Elle se referme dès qu'elle perd
//! le focus (clic ailleurs, autre app). L'interface (`src/components/TrayPopup.tsx`) charge les
//! articles, ajuste la hauteur puis appelle `tray_ready` pour placer et afficher la fenêtre.

use std::sync::Mutex;
use std::time::{Duration, Instant};

use tauri::{AppHandle, Emitter, Manager, PhysicalPosition, Rect, WebviewUrl, WebviewWindow, WebviewWindowBuilder};

pub const LABEL: &str = "tray";
/// Largeur en points ; la hauteur est ajustée par l'interface selon le nombre d'articles.
const WIDTH: f64 = 340.0;
const HEIGHT: f64 = 420.0;
/// Écart entre la barre des menus et la fenêtre, en points.
const GAP: f64 = 6.0;

#[derive(Default)]
pub struct TrayPopup {
    /// Dernier relâchement du bouton gauche sur l'icône (pour reconnaître un double-clic).
    last_click: Mutex<Option<Instant>>,
    /// Dernière fois que la fenêtre a été masquée.
    hidden_at: Mutex<Option<Instant>>,
    /// Position et taille de l'icône au dernier clic (pixels physiques).
    anchor: Mutex<Option<Rect>>,
    /// Un clic sur l'icône a demandé l'ouverture, en attente que l'interface soit prête.
    /// Sans ce drapeau, l'actualisation des flux en arrière-plan (qui recharge la fenêtre masquée
    /// puis appelle `tray_ready`) rouvrait la fenêtre toute seule.
    show_requested: Mutex<bool>,
}

/// Délai de double-clic choisi dans Réglages Système › Souris (ou Trackpad).
fn double_click_interval() -> Duration {
    #[cfg(target_os = "macos")]
    {
        use objc2::{class, msg_send};
        // SAFETY : méthode de classe sans argument, qui renvoie un NSTimeInterval (f64).
        let seconds: f64 = unsafe { msg_send![class!(NSEvent), doubleClickInterval] };
        Duration::from_secs_f64(seconds.clamp(0.2, 0.8))
    }
    #[cfg(not(target_os = "macos"))]
    Duration::from_millis(400)
}

/// Clic gauche relâché sur l'icône.
pub fn on_left_click(app: &AppHandle, rect: Rect) {
    let state = app.state::<TrayPopup>();
    let now = Instant::now();
    let previous = state.last_click.lock().ok().and_then(|mut last| last.replace(now));
    if previous.is_some_and(|t| now.duration_since(t) <= double_click_interval()) {
        // Double-clic : le premier clic a ouvert la petite fenêtre, on la referme et on ouvre Flux.
        if let Ok(mut last) = state.last_click.lock() {
            *last = None;
        }
        hide(app);
        crate::notifications::show_main(app);
        return;
    }
    if let Ok(mut anchor) = state.anchor.lock() {
        *anchor = Some(rect);
    }
    match app.get_webview_window(LABEL) {
        // Clic sur l'icône alors que la fenêtre est ouverte : on la referme.
        Some(window) if window.is_visible().unwrap_or(false) => hide(app),
        Some(window) => {
            // Elle vient peut-être de se masquer à cause de ce même clic (perte du focus) :
            // dans ce cas, le clic voulait la refermer, pas la rouvrir.
            let just_hidden = state
                .hidden_at
                .lock()
                .ok()
                .and_then(|h| *h)
                .is_some_and(|t| now.duration_since(t) < Duration::from_millis(300));
            if !just_hidden {
                place(&window);
                let _ = window.show();
                let _ = window.set_focus();
                // L'interface recharge les articles, puis appelle `tray_ready` si la hauteur change.
                let _ = app.emit_to(LABEL, "tray-shown", ());
            }
        }
        // Premier clic : la fenêtre est créée masquée ; l'interface l'affichera une fois prête.
        None => {
            if let Ok(mut requested) = state.show_requested.lock() {
                *requested = true;
            }
            if let Err(e) = create(app) {
                eprintln!("barre des menus : {e}");
            }
        }
    }
}

pub fn hide(app: &AppHandle) {
    if let Ok(mut requested) = app.state::<TrayPopup>().show_requested.lock() {
        *requested = false;
    }
    if let Some(window) = app.get_webview_window(LABEL) {
        if window.is_visible().unwrap_or(false) {
            let _ = window.hide();
        }
    }
    if let Ok(mut hidden) = app.state::<TrayPopup>().hidden_at.lock() {
        *hidden = Some(Instant::now());
    }
}

/// Appelée par l'interface quand le contenu est prêt (et après un changement de hauteur).
/// N'affiche la fenêtre que si un clic sur l'icône l'a demandé : l'interface recharge aussi les
/// articles quand les flux sont actualisés, y compris quand la fenêtre est masquée.
pub fn ready(app: &AppHandle) {
    let Some(window) = app.get_webview_window(LABEL) else { return };
    if window.is_visible().unwrap_or(false) {
        // Déjà ouverte : la hauteur a pu changer, on la replace sous l'icône.
        place(&window);
        return;
    }
    let requested = app
        .state::<TrayPopup>()
        .show_requested
        .lock()
        .map(|mut r| std::mem::replace(&mut *r, false))
        .unwrap_or(false);
    if requested {
        place(&window);
        let _ = window.show();
        let _ = window.set_focus();
    }
}

/// Place la fenêtre sous l'icône, centrée sur elle, sans dépasser le bord de l'écran.
fn place(window: &WebviewWindow) {
    let Some(rect) = window.app_handle().state::<TrayPopup>().anchor.lock().ok().and_then(|a| *a) else {
        return;
    };
    let scale = window.scale_factor().unwrap_or(2.0);
    let icon = rect.position.to_physical::<f64>(scale);
    let icon_size = rect.size.to_physical::<f64>(scale);
    let width = window.outer_size().map(|s| s.width as f64).unwrap_or(WIDTH * scale);
    let mut x = icon.x + icon_size.width / 2.0 - width / 2.0;
    let y = icon.y + icon_size.height + GAP * scale;
    let _ = window.set_position(PhysicalPosition::new(x, y));
    // L'icône peut être tout à droite de la barre (près de l'horloge) : on ramène la fenêtre dans l'écran.
    if let Ok(Some(monitor)) = window.current_monitor() {
        let left = monitor.position().x as f64 + 8.0 * scale;
        let right = monitor.position().x as f64 + monitor.size().width as f64 - 8.0 * scale;
        let clamped = x.min(right - width).max(left);
        if (clamped - x).abs() > 0.5 {
            x = clamped;
            let _ = window.set_position(PhysicalPosition::new(x, y));
        }
    }
}

fn create(app: &AppHandle) -> tauri::Result<WebviewWindow> {
    let builder = WebviewWindowBuilder::new(app, LABEL, WebviewUrl::App("index.html".into()))
        .title("Flux")
        .inner_size(WIDTH, HEIGHT)
        .resizable(false)
        .minimizable(false)
        .maximizable(false)
        .closable(false)
        .always_on_top(true)
        .skip_taskbar(true)
        .visible_on_all_workspaces(true)
        .visible(false);
    // Fenêtre « titrée » mais sans titre ni boutons : macOS lui donne ses coins arrondis et son ombre.
    #[cfg(target_os = "macos")]
    let builder = builder.title_bar_style(tauri::TitleBarStyle::Overlay).hidden_title(true);
    let window = builder.build()?;
    hide_window_buttons(&window);
    Ok(window)
}

/// Masque les trois boutons de la fenêtre et l'empêche d'être déplacée.
#[cfg(target_os = "macos")]
fn hide_window_buttons(window: &WebviewWindow) {
    use objc2::msg_send;
    use objc2::runtime::{AnyObject, Bool};

    let Ok(pointer) = window.ns_window() else { return };
    // SAFETY : `ns_window` renvoie la NSWindow de cette fenêtre ; appel sur le fil principal
    // (événement de l'icône de la barre des menus).
    let Some(ns_window) = (unsafe { pointer.cast::<AnyObject>().as_ref() }) else { return };
    unsafe {
        // NSWindowCloseButton, NSWindowMiniaturizeButton, NSWindowZoomButton
        for kind in 0usize..3 {
            let button: *mut AnyObject = msg_send![ns_window, standardWindowButton: kind];
            if let Some(button) = button.as_ref() {
                let _: () = msg_send![button, setHidden: Bool::YES];
            }
        }
        let _: () = msg_send![ns_window, setMovable: Bool::NO];
    }
}

#[cfg(not(target_os = "macos"))]
fn hide_window_buttons(_window: &WebviewWindow) {}
