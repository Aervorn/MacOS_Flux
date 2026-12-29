# Flux — version Tauri (branche `tauri`)

App Tauri 2 + Rust + React + TypeScript (depuis la 0.8.0, c'est l'app principale).
L'ancienne app Swift est dans `swift/` et au tag `swift-final`.

## Prérequis
Rust (rustup, cibles `aarch64-apple-darwin` et `x86_64-apple-darwin`), Node, pnpm, Xcode.

## Commandes
```bash
pnpm install                       # dépendances du front
pnpm tauri icon Design/icon.png    # régénère src-tauri/icons ; supprimer ensuite tout sauf 32x32, 128x128, 128x128@2x, icon.icns, icon.png
pnpm check:i18n                    # fr.json et en.json ont les mêmes clés, chaque erreur du Rust est traduite
pnpm lint:css                      # pas de couleur, rayon ni taille en dur dans le CSS
cargo test -p flux-core            # tests du cœur Rust
pnpm tauri dev                     # lance l'app en développement
```

## Organisation
- `crates/flux-core/` : logique métier Rust, sans dépendance à Tauri.
- `src-tauri/` : coque Tauri (commandes, fenêtre, bundle).
- `src/` : interface React ; `src/styles/tokens.css` = palette (sombre mesurée, clair provisoire).
- `web-dist/` : sortie du build du front (`dist/` est réservé à `scripts/make-dmg.sh`).

## À améliorer (todo)

- **Export PDF** : fait (`src-tauri/src/pdf.rs`) — fenêtre d'enregistrement, puis `NSPrintOperation` de la WKWebView en travail « enregistrer » (objc2, appels bruts), avec la mise en page d'impression. L'opération se termine en arrière-plan : on attend que le fichier cesse de grossir (40 s max).
- **Vidéos intégrées** : faites (`src/reader/video.ts`) pour YouTube, Vimeo, Dailymotion — emplacement « Lire la vidéo », lecteur créé au clic (adresse reconstruite depuis l'identifiant, sandbox, youtube-nocookie). Les autres lecteurs (Twitch, PeerTube, lecteurs maison de certains journaux) restent des liens.
- **Menus contextuels** : faits pour les flux, dossiers, tags, articles et sélections multiples. Faits aussi : icône (symbole ou emoji) et couleur d'un dossier (`FolderStyleDialog`), glisser-déposer d'un flux vers un dossier — suivi à la souris (le glisser-déposer HTML de la WebView refuse le dépôt) avec ouverture d'un dossier fermé après 0,6 s.
- **Archivage des favoris** : fait (`archive.rs`) — images (miniature + 50 du texte) dans `archive/`, texte complet récupéré par l'interface (`offline.ts`). Un favori garde ce qui a pu être téléchargé à l'ajout ; pas de nouvel essai pour une page qui a échoué.
- **Doublons par le sens** : fait (`semantic.rs`, NLEmbedding via objc2, macOS seulement). Les groupes existants ne sont recalculés qu'au changement de sensibilité.
- **Filtres** : portent uniquement sur le titre (comme l'app Swift) ; pas de glisser-déposer ni d'ordre des règles (la plus ancienne l'emporte).
- **Dossiers intelligents** : `smart.rs` (tables `smart_folders`, `smart_folder_keywords`, `smart_folder_articles`, migration v2). Un dossier a une liste de mots-clés (un seul suffit) cherchés dans le titre, avec l'option « mot entier ». L'appartenance est recalculée en entier par `smart::rebuild`, appelée à la fin de `filters::apply` (nouveaux articles, règles d'exclusion, synchro) et à chaque changement d'un dossier. Un article rangé quitte la vue de son flux et du dossier de son flux (liste, compteurs, « tout marquer comme lu ») mais reste dans « Tous » et « Non lus » ; il est dans chaque dossier qui correspond ; un article masqué par une règle d'exclusion n'y est pas. Limites : titre seulement, pas de portée par flux, synchronisés entre Mac depuis le format v2 (nom, mots-clés, option, icône et couleur ; l'appartenance est recalculée sur chaque Mac) et inclus dans la sauvegarde (base SQLite).
- **Recherche** : options « titre » et/ou « corps » (réglages `searchInTitle` / `searchInBody`). Le corps est le texte indexé (`search_text`) sans le titre qui le commence ; les articles dont le texte complet n'a pas encore été récupéré ne sont cherchés que dans le résumé et le contenu du flux.
- **Résumé en liste** : réglage `summaryLines` (0 à 4, 2 par défaut) à la place de `showSummary` (migré au chargement : non = 0, oui = 2). Le résumé stocké est limité à 280 caractères : à 4 lignes dans une liste large, il peut tenir en moins de 4 lignes.
- **Cache d'images** : limite 250 Mo–5 Go, suppression des moins récemment utilisées (mtime « touché » à chaque affichage), bouton Vider (`offline.rs`). L'archive des favoris est un autre dossier, jamais touchée.
- **Erreurs de flux** : pastille dans la barre latérale (infobulle : message et date de la dernière actualisation réussie) et « Voir l’erreur… » dans le menu du flux. Seule la dernière erreur est conservée.
- **Barre des menus** : fait (`src-tauri/src/tray_popup.rs`, `src/components/TrayPopup.tsx`). Clic gauche = petite fenêtre des 5 derniers articles (fenêtre « tray », créée au premier clic puis masquée, refermée à la perte du focus ou par Échap), double-clic = ouvrir Flux, clic droit = menu. macOS ne signale pas les double-clics sur une icône de la barre des menus : ils sont reconnus d'après `NSEvent.doubleClickInterval`, la petite fenêtre apparaît donc un instant avant l'ouverture de Flux.
  La petite fenêtre ne montre que les **non lus** (`hideRead`) ; un clic droit sur un article propose « Marquer comme lu » (menu `ContextMenu`, puis évènement `articles-changed` pour que la fenêtre principale se mette à jour).
- **Lancement à l'ouverture de session** : fait (`autostart.rs`) — agent de lancement `~/Library/LaunchAgents/<identifiant>.login.plist` avec l'argument `--autostart`, sans dépendance. Réglage dans Réglages › Notifications ; avec « barre des menus », Flux démarre sans fenêtre. Limites : refusé en développement (`tauri dev`), macOS 13+ signale l'ajout d'un élément d'ouverture en arrière-plan, et la fenêtre peut apparaître un instant avant d'être masquée (non vérifié).
- **Mises à jour** : logique, textes et interface viennent d'`aervorn-ui` (`UpdateRow`, `UpdateDialog`, `UpdateSettings`) ; `src/updater.ts` crée l'unique `updater`, démarré par la fenêtre principale seulement (permissions dans `capabilities/main.json`). Rust ne cherche rien : `update_tick_loop` (`lib.rs`) envoie `update-tick` toutes les 5 minutes, car les minuteries d'une fenêtre masquée sont ralenties, et la page appelle `updater.checkIfDue()`. Quand elle trouve une version, elle appelle la commande `update_found` : fenêtre masquée ou réduite, une notification par version (`notifications::update_found`, même si les notifications d'articles sont coupées), dont le clic ouvre la fenêtre de mise à jour (`update-open`). Limites : rien si macOS n'autorise pas les notifications de Flux, et la version déjà annoncée est oubliée quand Flux redémarre. Désactivées en développement et dans la version de test (identifiant en `.test`).
- **Téléchargements conditionnels** : `feeds.etag` / `feeds.last_modified` (migration v3) sont renvoyés au serveur, qui répond 304 si le flux n'a pas changé. Effacés quand la durée de conservation ou l'adresse du flux change.
- **Articles sans date** : une fois lus et nettoyés, leur identifiant reste dans `pruned_articles` tant que leur flux les propose, sinon ils reviendraient en « non lu ».
- **CSP** : définie dans `tauri.conf.json`. Elle ne s'applique pas avec `pnpm tauri dev` (page servie par Vite) : à vérifier dans une app compilée. `base-uri` doit rester ouvert à http(s), l'extraction d'article en a besoin (`extract.ts`) ; un nouveau lecteur vidéo est à ajouter dans `frame-src`.
- **Envoi des notifications** : par `swift/Notifications.swift` (UserNotifications) depuis la 0.13.2. `tauri-plugin-notification` a été retiré : il passe par l'ancienne interface d'Apple (NSUserNotification), que macOS récent accepte sans rien afficher ni signaler. Ce qu'ouvre un clic est gardé dans la notification (`Target`). Indisponible en développement (`tauri dev`, hors app empaquetée) ; un refus de macOS est écrit dans le Terminal, et dans les réglages pour la notification de test.
- **Une seule instance** : fait (`single_instance.rs`) — au démarrage, l'agent de lancement et la réouverture des apps de macOS pouvaient lancer deux Flux (deux icônes dans la barre des menus). Une instance qui en trouve une plus ancienne (même identifiant, numéro de processus plus petit) s'arrête.
- **Icône du Dock claire / sombre** : fait (0.11.2) via une icône Icon Composer (`src-tauri/icons/AppIcon.icon`, avec `fill-specializations` clair et sombre), déclarée dans `bundle.icon` de `tauri.conf.json` comme pour Nuvora. Tauri la compile en `Assets.car` au build (Xcode 26 requis) et macOS 26 choisit la variante tout seul, même app fermée. Limite : macOS 14 et 15 gardent l'icône claire (`icon.icns`). Pas de code Rust pour ça.
- **Miniatures en retard** : fait (0.11.3, `retry_recent_images` dans `refresh.rs`) — à chaque actualisation, les images des articles des 3 derniers jours dont l'adresse est connue mais qui ne sont pas dans le cache sont retéléchargées (30 au plus). Avant, `fill_images` ne traitait que les nouveaux articles, une image publiée après l'article n'était jamais reprise.
- **Mode hors ligne** : fait. Texte complet des non lus et favoris (400 max) extrait par l'interface (Readability tourne dans la WebView), puis images ; détection de la connexion par une requête vers captive.apple.com (navigator.onLine est peu fiable dans la WebView). Une page dont l'extraction échoue n'est pas retentée avant le prochain lancement.

- **Interface à la manière de Nuvora / Glypho / Octopus** : jetons dans `src/styles/tokens.css` (`light-dark()`, fonds chauds, accent `AccentColor`), barre latérale pleine hauteur sur `--bg-sidebar`, en-tête de 52 px, menus contextuels et dialogues sans liseré. Les thèmes Sépia, Aube, Noir pur, Nord et Forêt ont disparu : Réglages › Apparence propose Système / Clair / Sombre et une couleur d'accent (`theme.ts` ramène les anciennes valeurs). Les anciens noms de variables (`--surface`, `--pill`, `--border`…) restent en alias dans `tokens.css`. Depuis la 0.13.0, les réglages sont un écran de cartes en colonnes (`SettingsScreen.tsx`).
- **Menu « Flux »** : construit de zéro (`menu.rs`, comme Octopus et Glypho), dans la langue de l'interface ; « À propos de Flux » ouvre la même fenêtre que le menu ⋯ de la barre d'en-tête (évènement `menu-about`), « Réglages… » (⌘,) l'évènement `menu-settings`.

## Synchronisation iCloud (en cours)
- Format JSON **v2** (depuis la 0.8.5, pour les dossiers intelligents), dossier `iCloud Drive/Flux/devices/`. Il casse la compatibilité avec l'app Swift et les versions 0.8.0 / 0.8.1 (format v1) : un fichier d'une autre version est ignoré et signalé dans Réglages › Synchronisation (`SyncReport::incompatible`). Les deux Mac doivent donc passer en 0.8.5 ; entre-temps ils ne se voient plus. Les anciens fichiers v1 restent dans le dossier, sans effet.
- Le changement d'adresse d'un flux (`previousURL`) est repris : l'autre Mac fait la même migration (`manage::migrate_feed`) avant le traitement des pierres tombales, donc articles, états et tags sont conservés. Si les deux adresses existent déjà sur l'autre Mac, l'ancienne est simplement supprimée.
- Un fichier de synchro vieux de plus de 60 jours (durée de vie des pierres tombales) est ignoré, sinon il ferait revenir ce qui a été supprimé ; un Mac actif réécrit le sien chaque semaine. Exception : un Mac neuf, sans flux, qui ne trouve que de vieux fichiers. Limite : un Mac rallumé après plus de 60 jours republie ses flux, y compris ceux supprimés ailleurs entre-temps.
- Limites connues : un fichier iCloud pas encore téléchargé est demandé via `brctl` mais n'est lu qu'à la synchro suivante ; la base est bloquée brièvement pendant la fusion, pas pendant la lecture des fichiers.
- Testée à la main (lecture, ajout/suppression de flux) : OK.

## Sauvegarde iCloud (en cours)
- Une archive `.zip` par jour dans `iCloud Drive/Flux/Sauvegardes/<Mac>/` (`Sauvegardes Tauri` jusqu'à la 0.13.2 ; l'app Swift utilisait déjà `Sauvegardes`, dans un format incompatible : ses archives y sont refusées à la restauration, et comptent dans le nombre à garder). Contient la base SQLite (réglages compris), `Infos.json` et, en option, les images des favoris.
- La base restaurée est contrôlée avant d'être acceptée (`quick_check`, version du schéma) : une sauvegarde abîmée ou trop récente est refusée.
- Restauration appliquée au lancement suivant (base actuelle gardée dans `before-restore/`, identifiant de synchro conservé, mémoire de synchro effacée). En développement (`tauri dev`), la relance est manuelle.
- Limites : une restauration ne peut pas lire les sauvegardes de l'app Swift (utiliser l'import de données Swift) ; archive pas encore téléchargée d'iCloud : attente jusqu'à 2 minutes ; images des favoris limitées à ce qui est dans les dossiers d'images connus.

## Version de test (DMG)
- `./scripts/make-tauri-test-dmg.sh` : app universelle « Flux Test » (identifiant `io.github.aervorn.flux.test`), signée « Aervorn Code Signing », DMG dans `dist/`. Installable à côté de l'app finale ; ses données sont séparées, y compris dans iCloud (dossier `iCloud Drive/Flux Test/`).

## Release
- Clé de mise à jour (une fois) : `./scripts/setup-updater-key.sh` → `~/.tauri/flux-updater.key` (à sauvegarder, avec son mot de passe) et clé publique dans `tauri.conf.json`.
- `./scripts/make-dmg.sh` : build universel signé (`src-tauri/tauri.release.conf.json`), DMG, `dist/latest.json` (updater Tauri), `appcast.xml` (Sparkle, pour les utilisateurs de l'app Swift ≤ 0.6). Le numéro de build (`bundleVersion` dans `tauri.conf.json`) doit toujours augmenter et rester numérique : Sparkle le compare à celui de l'app Swift installée (6).
- `src-tauri/Info.plist` contient la clé publique Sparkle de l'app Swift : c'est ce qui permet à Sparkle d'accepter le DMG Tauri comme mise à jour. Non testé de bout en bout avant la première release.

## Écarts avec l'app Swift
Aucun écart de fonctions connu : statistiques, hors ligne, archive, raccourcis à une touche, sélection multiple, changement d'adresse, visite guidée et comparaison par le sens sont là. Restent les limites listées plus haut (préchargement limité à 400 articles, etc.) et, côté clavier, des raccourcis lus par lettre (`e.key`) pour ⌘A à cause de l'AZERTY.
