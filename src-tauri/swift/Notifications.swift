// Notifications de Flux : autorisation (Réglages Système › Notifications), envoi et clics.
//
// Tout passe par l'interface actuelle d'Apple (UserNotifications). Le module de Tauri utilise
// l'ancienne (NSUserNotification), dont macOS récent n'affiche plus les notifications.

import Foundation
import UserNotifications

private final class StatusBox: @unchecked Sendable {
    var value: Int32 = -1
}

/// UNUserNotificationCenter plante hors d'une app empaquetée (binaire lancé seul, `tauri dev`).
private func insideAppBundle() -> Bool {
    Bundle.main.bundleIdentifier != nil && Bundle.main.bundleURL.pathExtension == "app"
}

/// -1 inconnu (hors app empaquetée), 0 pas encore demandé, 1 refusé, 2 autorisé.
/// Bloque jusqu'à la réponse : à appeler hors du fil principal.
@_cdecl("flux_notify_status")
public func fluxNotifyStatus() -> Int32 {
    guard insideAppBundle() else { return -1 }
    let box = StatusBox()
    let done = DispatchSemaphore(value: 0)
    UNUserNotificationCenter.current().getNotificationSettings { settings in
        switch settings.authorizationStatus {
        case .notDetermined: box.value = 0
        case .denied: box.value = 1
        default: box.value = 2 // autorisé, provisoire…
        }
        done.signal()
    }
    done.wait()
    return box.value
}

/// Affiche la demande d'autorisation de macOS (une seule fois : ensuite, seuls les Réglages
/// Système permettent de changer d'avis), puis renvoie l'état comme `flux_notify_status`.
@_cdecl("flux_notify_request")
public func fluxNotifyRequest() -> Int32 {
    guard insideAppBundle() else { return -1 }
    let done = DispatchSemaphore(value: 0)
    UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) { _, _ in
        done.signal()
    }
    done.wait()
    return fluxNotifyStatus()
}

/// Affiche les notifications même quand Flux est au premier plan (c'est Flux qui décide de les
/// envoyer ou non), et transmet les clics.
private final class NotificationDelegate: NSObject, UNUserNotificationCenterDelegate {
    private let onOpen: @convention(c) (UnsafePointer<CChar>) -> Void

    init(onOpen: @escaping @convention(c) (UnsafePointer<CChar>) -> Void) {
        self.onOpen = onOpen
        super.init()
    }

    func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        willPresent notification: UNNotification,
        withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void
    ) {
        completionHandler([.banner, .list])
    }

    func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        didReceive response: UNNotificationResponse,
        withCompletionHandler completionHandler: @escaping () -> Void
    ) {
        if response.actionIdentifier == UNNotificationDefaultActionIdentifier {
            let target = response.notification.request.content.userInfo["target"] as? String ?? ""
            target.withCString { onOpen($0) }
        }
        completionHandler()
    }
}

/// macOS ne garde qu'une référence faible vers le délégué : on le retient ici.
private var notificationDelegate: NotificationDelegate?

/// À appeler une fois, au lancement : `onOpen` reçoit la cible de la notification cliquée.
@_cdecl("flux_notify_listen")
public func fluxNotifyListen(_ onOpen: @escaping @convention(c) (UnsafePointer<CChar>) -> Void) {
    guard insideAppBundle() else { return }
    let delegate = NotificationDelegate(onOpen: onOpen)
    notificationDelegate = delegate
    UNUserNotificationCenter.current().delegate = delegate
}

/// Envoie une notification : 0 acceptée par macOS, 1 refusée, -1 hors app empaquetée.
/// Bloque jusqu'à la réponse (5 secondes au plus) : à appeler hors du fil principal.
@_cdecl("flux_notify_send")
public func fluxNotifySend(
    _ title: UnsafePointer<CChar>, _ body: UnsafePointer<CChar>, _ target: UnsafePointer<CChar>
) -> Int32 {
    guard insideAppBundle() else { return -1 }
    let content = UNMutableNotificationContent()
    content.title = String(cString: title)
    content.body = String(cString: body)
    content.userInfo = ["target": String(cString: target)]
    let request = UNNotificationRequest(identifier: UUID().uuidString, content: content, trigger: nil)

    let result = StatusBox()
    let done = DispatchSemaphore(value: 0)
    UNUserNotificationCenter.current().add(request) { error in
        if let error {
            // Diagnostic (visible en lançant Flux depuis le Terminal)
            FileHandle.standardError.write(Data("notification refusée par macOS : \(error)\n".utf8))
        }
        result.value = error == nil ? 0 : 1
        done.signal()
    }
    guard done.wait(timeout: .now() + 5) == .success else { return 1 }
    return result.value
}
