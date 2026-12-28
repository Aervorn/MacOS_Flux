//! Notifications (nouveaux articles, nouvelle version de Flux) et icône dans la barre des menus.
//!
//! Tout se passe côté Rust : l'actualisation régulière tourne ici (voir `refresh_loop`), même
//! quand la fenêtre est fermée et que Flux ne vit plus que dans la barre des menus.
//!
//! L'envoi passe par `swift/Notifications.swift` (UserNotifications, l'interface actuelle d'Apple).
//! `tauri-plugin-notification` utilise l'ancienne, abandonnée depuis macOS 11 : macOS récent
//! n'affiche plus ses notifications, sans signaler d'erreur.

use std::sync::{Mutex, OnceLock};

use tauri::image::Image;
use tauri::menu::{Menu, MenuBuilder, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager};

use crate::{AppState, UpdateInfo};

/// Au-delà, une seule notification regroupe les nouveaux articles.
const MAX_SEPARATE: usize = 3;
const TRAY_ID: &str = "flux";

/// Ce qu'ouvre un clic sur une notification. macOS garde cette valeur avec la notification, sous
/// forme de texte, et la rend au moment du clic.
#[derive(Debug, PartialEq)]
enum Target {
    Article(String),
    Unread,
    /// La fenêtre de mise à jour
    Update,
}

impl Target {
    fn encode(&self) -> String {
        match self {
            Target::Article(key) => format!("article:{key}"),
            Target::Unread => "unread".into(),
            Target::Update => "update".into(),
        }
    }

    fn decode(text: &str) -> Self {
        match text.strip_prefix("article:") {
            Some(key) => Target::Article(key.to_string()),
            None if text == "update" => Target::Update,
            None => Target::Unread,
        }
    }
}

#[derive(Default)]
pub struct Notifier {
    /// Dernière mise à jour signalée : une seule notification par version, et le contenu de la
    /// fenêtre ouverte par un clic.
    update: Mutex<Option<UpdateInfo>>,
}

fn is_french(app: &AppHandle) -> bool {
    app.state::<AppState>().language.lock().map(|l| l.as_str() == "fr").unwrap_or(true)
}

/// Envoie une notification sans attendre la réponse de macOS (un refus est écrit dans le Terminal).
fn show(title: &str, body: &str, target: &Target) {
    let (title, body, target) = (title.to_string(), body.to_string(), target.encode());
    std::thread::spawn(move || {
        if let Err(e) = send(&title, &body, &target) {
            eprintln!("notification : {e}");
        }
    });
}

/// La fenêtre est devant l'utilisateur : inutile de le prévenir.
fn window_in_front(app: &AppHandle) -> bool {
    app.get_webview_window("main").is_some_and(|w| {
        w.is_visible().unwrap_or(false) && w.is_focused().unwrap_or(false) && !w.is_minimized().unwrap_or(false)
    })
}

/// Après une actualisation : prévient des articles arrivés, selon les réglages.
pub fn after_refresh(app: &AppHandle, keys: &[String]) {
    let in_front = window_in_front(app);
    // Diagnostic (visible en lançant Flux depuis le Terminal)
    eprintln!("notifications : {} nouvel(s) article(s), fenêtre au premier plan : {in_front}", keys.len());
    if keys.is_empty() {
        return;
    }
    let state = app.state::<AppState>();
    let items = {
        let Ok(conn) = state.db.lock() else { return };
        let Ok(prefs) = flux_core::db::load_prefs(&conn) else { return };
        if in_front && !prefs.notify_in_front {
            return;
        }
        match flux_core::notify::candidates(&conn, keys, &prefs, flux_core::feeds::now()) {
            Ok(items) => items,
            Err(e) => {
                eprintln!("notifications : {e}");
                return;
            }
        }
    };
    eprintln!("notifications : {} article(s) retenu(s) par les réglages", items.len());
    if items.is_empty() {
        return;
    }
    if items.len() <= MAX_SEPARATE {
        for item in items {
            show(&item.source, &item.title, &Target::Article(item.key));
        }
        return;
    }
    let mut sources: Vec<&str> = Vec::new();
    for item in &items {
        if !sources.contains(&item.source.as_str()) {
            sources.push(&item.source);
        }
    }
    let mut body = sources.iter().take(3).copied().collect::<Vec<_>>().join(", ");
    if sources.len() > 3 {
        body.push('…');
    }
    let title = if is_french(app) {
        format!("{} nouveaux articles", items.len())
    } else {
        format!("{} new articles", items.len())
    };
    show(&title, &body, &Target::Unread);
}

/// Notification d'essai (réglages), même quand la fenêtre est devant. Attend la réponse de macOS
/// (bloquant) : un refus s'affiche dans les réglages.
pub fn test(app: &AppHandle) -> Result<(), String> {
    let body = if is_french(app) {
        "Les notifications de Flux fonctionnent."
    } else {
        "Flux notifications are working."
    };
    send("Flux", body, &Target::Unread.encode())
}

/// Nouvelle version trouvée. Fenêtre visible : la barre latérale l'indique, rien de plus. Fenêtre
/// fermée (barre des menus) ou réduite : une notification, une seule fois par version.
pub fn update_found(app: &AppHandle, info: &UpdateInfo) {
    let visible = app
        .get_webview_window("main")
        .is_some_and(|w| w.is_visible().unwrap_or(false) && !w.is_minimized().unwrap_or(false));
    let already = match app.state::<AppState>().notifier.update.lock() {
        Ok(mut update) => update.replace(info.clone()).is_some_and(|old| old.version == info.version),
        Err(_) => true,
    };
    // Diagnostic (visible en lançant Flux depuis le Terminal)
    eprintln!("mise à jour : {} trouvée, fenêtre visible : {visible}, déjà signalée : {already}", info.version);
    if visible || already {
        return;
    }
    let (title, body) = if is_french(app) {
        (format!("Flux {} est disponible", info.version), "Clique pour voir les nouveautés et l’installer.")
    } else {
        (format!("Flux {} is available", info.version), "Click to see what's new and install it.")
    };
    show(&title, body, &Target::Update);
}

static APP: OnceLock<AppHandle> = OnceLock::new();

/// Un clic sur une notification ouvre Flux sur l'article, les non-lus ou la fenêtre de mise à jour.
/// À appeler au lancement, avant la première notification.
pub fn listen(app: &AppHandle) {
    if APP.set(app.clone()).is_err() {
        return;
    }
    #[cfg(target_os = "macos")]
    // SAFETY : `clicked` est une fonction, valide pendant toute la vie de l'app
    unsafe {
        ffi::flux_notify_listen(clicked)
    };
}

/// Appelée par `swift/Notifications.swift`.
#[cfg(target_os = "macos")]
extern "C" fn clicked(target: *const std::ffi::c_char) {
    // SAFETY : chaîne terminée par un zéro, valide pendant l'appel ; copiée ici
    let target = unsafe { std::ffi::CStr::from_ptr(target) }.to_string_lossy().into_owned();
    // Hors du rappel de macOS, qui attend qu'on lui rende la main
    std::thread::spawn(move || open(&target));
}

fn open(target: &str) {
    let Some(app) = APP.get() else { return };
    show_main(app);
    let _ = match Target::decode(target) {
        Target::Article(key) => app.emit("notification-open", Some(key)),
        Target::Unread => app.emit("notification-open", None::<String>),
        Target::Update => {
            // Flux relancé par le clic : version inconnue pour l'instant, la recherche du lancement s'en charge
            let info = app.state::<AppState>().notifier.update.lock().ok().and_then(|u| u.clone());
            info.map_or(Ok(()), |info| app.emit("update-open", info))
        }
    };
}

/// Fait réapparaître la fenêtre principale (masquée, réduite ou derrière d'autres),
/// avec l'icône du Dock.
pub fn show_main(app: &AppHandle) {
    #[cfg(target_os = "macos")]
    let _ = app.set_activation_policy(tauri::ActivationPolicy::Regular);
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

/// Masque la fenêtre et retire Flux du Dock : il ne reste que l'icône de la barre des menus.
pub fn hide_to_menu_bar(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.hide();
    }
    #[cfg(target_os = "macos")]
    let _ = app.set_activation_policy(tauri::ActivationPolicy::Accessory);
}

fn tray_menu(app: &AppHandle) -> tauri::Result<Menu<tauri::Wry>> {
    let fr = is_french(app);
    let label = |f: &'static str, e: &'static str| if fr { f } else { e };
    MenuBuilder::new(app)
        .item(&MenuItem::with_id(app, "tray_open", label("Ouvrir Flux", "Open Flux"), true, None::<&str>)?)
        .item(&MenuItem::with_id(app, "tray_refresh", label("Actualiser les flux", "Refresh feeds"), true, None::<&str>)?)
        .separator()
        .item(&MenuItem::with_id(app, "tray_quit", label("Quitter Flux", "Quit Flux"), true, None::<&str>)?)
        .build()
}

/// Crée l'icône de la barre des menus (visible seulement si l'option est activée).
pub fn setup_tray(app: &AppHandle, visible: bool) -> tauri::Result<()> {
    let tray = TrayIconBuilder::with_id(TRAY_ID)
        .icon(Image::from_bytes(include_bytes!("../icons/tray.png"))?)
        // Image « modèle » : macOS la colore lui-même selon la barre des menus (claire ou sombre)
        .icon_as_template(true)
        .tooltip("Flux")
        .menu(&tray_menu(app)?)
        // Clic gauche : derniers articles (voir `tray_popup`) ; le menu passe au clic droit.
        .show_menu_on_left_click(false)
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                rect,
                ..
            } = event
            {
                crate::tray_popup::on_left_click(tray.app_handle(), rect);
            }
        })
        .on_menu_event(|app, event| match event.id().as_ref() {
            "tray_open" => {
                crate::tray_popup::hide(app);
                show_main(app);
            }
            "tray_refresh" => {
                let app = app.clone();
                tauri::async_runtime::spawn(async move {
                    if let Ok(report) = crate::run_refresh(&app).await {
                        let _ = app.emit("feeds-refreshed", &report);
                    }
                });
            }
            "tray_quit" => app.exit(0),
            _ => {}
        })
        .build(app)?;
    tray.set_visible(visible)
}

pub fn set_tray_visible(app: &AppHandle, visible: bool) {
    if let Some(tray) = app.tray_by_id(TRAY_ID) {
        let _ = tray.set_visible(visible);
    }
}

/// Menu de l'icône dans la langue de l'interface.
pub fn relabel_tray(app: &AppHandle) {
    if let (Some(tray), Ok(menu)) = (app.tray_by_id(TRAY_ID), tray_menu(app)) {
        let _ = tray.set_menu(Some(menu));
    }
}

#[cfg(target_os = "macos")]
mod ffi {
    use std::ffi::c_char;

    unsafe extern "C" {
        pub fn flux_notify_listen(on_open: extern "C" fn(*const c_char));
        pub fn flux_notify_send(title: *const c_char, body: *const c_char, target: *const c_char) -> i32;
        pub fn flux_notify_status() -> i32;
        pub fn flux_notify_request() -> i32;
    }
}

/// Envoie la notification et attend la réponse de macOS (bloquant, 5 secondes au plus).
fn send(title: &str, body: &str, target: &str) -> Result<(), String> {
    #[cfg(target_os = "macos")]
    {
        let text = |s: &str| std::ffi::CString::new(s.replace('\0', "")).unwrap_or_default();
        let (title, body, target) = (text(title), text(body), text(target));
        // SAFETY : chaînes valides pendant l'appel, copiées par Swift
        match unsafe { ffi::flux_notify_send(title.as_ptr(), body.as_ptr(), target.as_ptr()) } {
            0 => Ok(()),
            -1 => Err("not-bundled".into()),
            _ => Err("flux:notification_refused".into()),
        }
    }
    #[cfg(not(target_os = "macos"))]
    {
        let _ = (title, body, target);
        Err("not-bundled".into())
    }
}

fn permission_name(code: i32) -> &'static str {
    match code {
        0 => "notDetermined",
        1 => "denied",
        2 => "authorized",
        _ => "unknown",
    }
}

/// Autorisation donnée à Flux dans Réglages Système › Notifications (bloquant).
pub fn permission() -> &'static str {
    #[cfg(target_os = "macos")]
    {
        // SAFETY : fonction sans argument (voir swift/Notifications.swift)
        permission_name(unsafe { ffi::flux_notify_status() })
    }
    #[cfg(not(target_os = "macos"))]
    permission_name(-1)
}

/// Demande l'autorisation à macOS (bloquant), puis renvoie l'état obtenu.
pub fn request_permission() -> &'static str {
    #[cfg(target_os = "macos")]
    {
        // SAFETY : fonction sans argument (voir swift/Notifications.swift)
        permission_name(unsafe { ffi::flux_notify_request() })
    }
    #[cfg(not(target_os = "macos"))]
    permission_name(-1)
}

#[cfg(test)]
mod tests {
    use super::Target;

    #[test]
    fn targets_survive_the_round_trip_through_macos() {
        for target in [Target::Article("https://a.fr/?x=article:1".into()), Target::Unread, Target::Update] {
            assert_eq!(Target::decode(&target.encode()), target);
        }
        assert_eq!(Target::decode(""), Target::Unread);
    }
}
