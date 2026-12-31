<p align="center">
  <img src="Design/Flux-icon.svg" width="128" alt="Icône de Flux" />
</p>

<h1 align="center">Flux</h1>

<p align="center">
  <a href="https://github.com/Aervorn/MacOS_Flux/releases/latest"><img src="https://img.shields.io/github/v/release/Aervorn/MacOS_Flux?label=version&color=FF6A3D" alt="Latest version" /></a>
  <img src="https://img.shields.io/badge/macOS-14%2B-1C1B33?logo=apple&logoColor=white" alt="macOS 14+" />
  <img src="https://img.shields.io/badge/Apple%20Silicon%20%26%20Intel-universelle-60A5FA" alt="App universelle" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-MIT-2DD4BF" alt="Licence MIT" /></a>
</p>

<p align="center">
  <a href="README.md">🇬🇧 English</a> · 🇫🇷 Français
</p>

---

Flux est un lecteur RSS simple et soigné pour macOS.

Tu ajoutes tes flux toi-même (pas d'annuaire, pas de compte, pas de recommandations), tu parcours les articles en liste avec miniatures ou en grille, et tu lis **l'article complet directement dans l'app**, sans ouvrir ton navigateur. Tout reste sur ton Mac.

Flux est une app [Tauri](https://tauri.app) (cœur en Rust, interface en React), en français et en anglais, avec une apparence claire, sombre ou automatique et sept couleurs d'accent. Les versions jusqu'à la 0.6 étaient des apps SwiftUI natives ; ce code est conservé dans le dossier [`swift/`](swift) et au tag `swift-final`.

> [!NOTE]
> **Développé avec l'aide d'une IA.** Flux est un projet perso que j'ai construit avec [Claude](https://claude.ai), l'assistant d'Anthropic : mes compétences ne m'auraient pas permis de le coder entièrement seul. J'ai défini ce que l'app devait faire, fait les choix d'interface et testé chaque version au quotidien ; Claude a écrit une grande partie du code. Autant jouer cartes sur table.

## 📸 Captures d'écran

<p align="center">
  <img src="docs/home_grid_fr.png" width="800" alt="Fenêtre principale de Flux" />
</p>

| **Accueil : le point du jour** | **Liste avec miniatures** |
|:---:|:---:|
| <img src="docs/home_briefing_fr.png" width="400" alt="Accueil avec le point du jour" /> | <img src="docs/home_list_fr.png" width="400" alt="Liste avec miniatures" /> |
| **Grille pleine largeur** | **Résumé par Apple Intelligence** |
| <img src="docs/home_grid-only_fr.png" width="400" alt="Grille pleine largeur" /> | <img src="docs/summary_fr.png" width="400" alt="Article avec un résumé par Apple Intelligence" /> |
| **Articles similaires regroupés** | **Réglages** |
| <img src="docs/similar_articles_fr.png" width="400" alt="Articles similaires regroupés" /> | <img src="docs/settings_fr.png" width="400" alt="Réglages de Flux" /> |
| **Statistiques de lecture** |  |
| <img src="docs/reading_statistics_fr.png" width="400" alt="Statistiques de lecture" /> |  |

## ✨ Fonctionnalités

### 📰 Tes flux, à ta façon

- **Ajoute un flux** en collant son adresse, ou simplement celle du site : Flux trouve le flux déclaré par le site, puis essaie les chemins habituels (`/feed`, `/rss`, `/atom.xml`…).
- **Des dossiers**, repliables, avec leur nombre de non-lus. Clic droit sur un flux pour le renommer, le ranger dans un dossier, ouvrir son site, copier son adresse ou le supprimer ; ou glisse-le sur un dossier. Clic droit sur un dossier pour changer son icône (symbole ou emoji) et sa couleur.
- **Import et export OPML** (menu de l'app) pour reprendre tes abonnements depuis un autre lecteur (NetNewsWire, Reeder, Feedly…) avec leurs dossiers, ou les sauvegarder.
- Le **favicon** du site s'affiche à côté de chaque flux ; la barre latérale et la liste se redimensionnent, et la fenêtre retient sa taille et sa position.
- **Limites :** les dossiers imbriqués d'un fichier OPML sont aplatis dans le dossier le plus proche. Les flux se glissent un par un. Un flux dont la dernière actualisation a échoué reçoit une pastille d'avertissement dans la barre latérale : survole-la (ou clic droit › Voir l’erreur…) pour lire le message et la date de la dernière actualisation réussie ; seule la dernière erreur est conservée, pas un historique.
- **Changer l'adresse d'un flux** (clic droit › Modifier l’adresse…) : saisis la nouvelle adresse du flux ou du site ; les articles, leur état de lecture et les favoris sont conservés, et la synchro transmet le changement à tes autres Mac.

### 🏠 Accueil

Flux s'ouvre sur l'**Accueil**, un point sur les nouveautés, sans rien à régler : la date, le nombre d'articles publiés aujourd'hui, tes non-lus et les flux en erreur ; les **sujets du moment** (repris par plusieurs de tes sources ces dernières 48 heures, les plus repris d'abord) ; tes **non-lus des dernières 24 heures**, avec un lien vers tous les autres ; et les derniers non-lus de chaque **dossier intelligent**. Un article s'ouvre à la place, avec une flèche de retour.

La page s'adapte à la fenêtre : Flux choisit le nombre d'articles et leur taille pour la remplir sans la faire défiler. Une section vide n'est pas affichée, et quand les non-lus du jour ne suffisent pas, de plus anciens complètent.

- **Limites :** les sujets du moment reposent sur le regroupement des articles similaires : la section disparaît s'il est désactivé. Dans une petite fenêtre avec beaucoup de sujets et de dossiers intelligents, la page peut encore défiler.

### 🖼️ Une liste agréable à parcourir

- Trois dispositions, à choisir dans la barre d'outils : **liste** (miniature, source, date, titre et 0 à 4 lignes du début de l'article, 2 par défaut), **grille** (cartes avec le titre, le nombre de colonnes s'adapte à la largeur) et **grille pleine largeur**, où l'article s'ouvre à sa place, avec une flèche de retour.
- Les miniatures viennent du flux (`media:thumbnail`, `enclosure`…), de la première image de l'article ou, en dernier recours, de l'`og:image` de la page.
- **Recherche** dans les articles de la vue en cours, dans le titre, le corps ou les deux (le bouton ✕ ou Échap vide le champ), bouton pour **masquer les articles lus**, **tout marquer comme lu**. Échap, ou un clic dans une zone vide de la liste, désélectionne l'article ouvert.
- Vues : Accueil, Tous les articles, Non lus, Favoris, Historique, dossiers, flux et tags.
- **Clavier :** J / K (ou les flèches) pour parcourir la liste, Espace pour faire défiler l'article puis passer au suivant en bas, M pour lu / non lu, S pour favori, B pour ouvrir l'article dans ton navigateur. Aussi ⌘A (tout sélectionner), ⌘N (ajouter un flux), ⌘R (actualiser), ⇧⌘K (tout marquer comme lu), ⌥⌘S (statistiques).
- **Sélection multiple :** ⌘-clic ou ⇧-clic pour sélectionner plusieurs articles, puis clic droit pour les marquer comme lus, les mettre en favoris ou leur ajouter un tag d'un coup.

### 📖 L'article complet, dans l'app

- Quand un flux ne donne qu'un extrait, Flux télécharge la page et en extrait l'article avec [Readability.js](https://github.com/mozilla/readability), le moteur du mode Lecture de Firefox. Un bouton bascule entre la version du flux et l'article complet.
- Mise en page soignée, claire ou sombre, avec une taille de texte réglable (⌘+ ou ⌘= / ⌘− / ⌘0), trois largeurs de texte et un choix de polices d'article. Les liens s'ouvrent dans ton navigateur par défaut.
- **L'adresse d'un lien** s'affiche en bas à gauche de l'article quand tu le survoles, ou quand tu l'atteins avec Tab : tu sais où il mène avant de cliquer.
- **Imprimer ou exporter en PDF** depuis la barre d'outils de l'article : le bouton PDF demande où enregistrer, puis écrit l'article dans un fichier avec la mise en page d'impression (sans barre latérale ni boutons).
- **Limites :** les articles réservés aux abonnés d'un site restent coupés, puisque le site ne fournit pas la suite. Les pages entièrement construites en JavaScript peuvent être mal extraites : le bouton « Ouvrir dans le navigateur » est là pour elles. L'adresse affichée est celle du lien : si le site redirige ensuite ailleurs, Flux ne peut pas le savoir ; un nom de domaine accentué s'affiche sous sa forme technique (`xn--…`). Les vidéos intégrées de YouTube, Vimeo et Dailymotion affichent un cadre « Lire la vidéo » et ne se chargent qu'au clic (et pas hors ligne) ; les autres lecteurs sont retirés de l'article, seul leur lien reste.

### ✨ Résumés par Apple Intelligence

Le bouton **Résumer** de la barre d'outils de l'article le résume en 3 à 5 points, dans la langue de l'interface, avec le modèle d'Apple calculé sur ton Mac : rien ne sort de ton Mac. Réglages › Lecture permet aussi de résumer automatiquement chaque article ouvert.

- **Limites :** il faut macOS 26 et un Mac Apple Silicon avec Apple Intelligence activée ; ailleurs, le bouton est masqué. Seuls les 7 000 premiers caractères d'un article sont résumés. Le modèle d'Apple peut encore refuser certains textes sensibles, et un résumé peut contenir des erreurs. Les résumés ne sont pas enregistrés : ils sont oubliés quand tu quittes Flux.

### 🧲 Articles similaires

Quand plusieurs sources publient le même sujet en moins de 48 heures, Flux les regroupe : un seul article apparaît dans les listes, avec un badge « +N », et l'article affiche les autres sources pour lire leur version. Le lire marque tout le groupe comme lu.

- Les articles sont regroupés quand ils pointent vers le même lien, ou que leurs titres partagent assez de mots distinctifs. Quatre niveaux dans le menu de l'app › Réglages : désactivé, faible, normal, élevé.
- Clic droit › Retirer du groupe quand deux sujets différents ont été regroupés.
- Les titres formulés différemment sont aussi comparés **par le sens**, avec les modèles de langue d'Apple calculés sur ton Mac (comme dans la version Swift).
- **Limites :** la comparaison par le sens demande le modèle de la langue du titre sur ton Mac (le français et l'anglais fonctionnent) ; sans lui, seuls les mots et les liens comptent. Le résultat n'est jamais parfait, d'où les niveaux de sensibilité.

### 🚫 Filtres par mots-clés

Des règles (menu › Filtres) agissent sur les articles selon un mot-clé dans leur titre, sans tenir compte de la casse ni des accents : **masquer** l'article, ou simplement le **marquer comme lu**. Les **dossiers intelligents** (section du même nom dans la barre latérale, au niveau de « Flux », ou menu › Filtres) regroupent les articles dont le titre contient l'un de leurs mots-clés (n'importe lequel), au mot entier ou non ; un article qui entre dans un dossier intelligent quitte son flux et le dossier de son flux, mais reste dans Tous et Non lus, et apparaît dans chaque dossier intelligent qui correspond. Une règle s'applique à tous les flux ou seulement à ceux que tu coches, au mot entier ou n'importe où dans le titre, et indique combien d'articles elle concerne.

- Les règles s'appliquent aux articles existants et à venir ; les favoris ne sont jamais filtrés. Supprimer une règle fait réapparaître les articles qu'elle masquait.
- **Limites :** seul le titre est vérifié, pas le texte de l'article ; la règle la plus ancienne l'emporte et l'ordre des règles ne se change pas. Les dossiers intelligents n'ont pas de portée par flux ni de mots-clés « à exclure ».

### ⭐ Favoris, tags et historique

- Les **favoris** ne sont jamais supprimés ni marqués comme lus automatiquement.
- **Des tags** pour ranger tes favoris (clic droit sur un article › Tags, ou bouton tag de la barre d'outils de l'article). Les tags sont listés dans la barre latérale.
- L'**historique** liste les articles ouverts, du plus récent au plus ancien.
- **Marquer les articles comme lus** tout de suite, après quelques secondes, ou jamais ; en option, marquer automatiquement les vieux articles comme lus ; supprimer les articles lus après le délai de ton choix (jamais pour les favoris).
- **Archive :** les images d'un favori (miniature et jusqu'à 50 images du texte) sont conservées dans un dossier permanent que ni la limite du cache ni « Vider le cache » ne touchent, et son texte complet est récupéré à l'ajout. Retirer le favori les libère.
- **Limites :** un favori archivé n'a que ce que Flux a pu télécharger à son ajout (une page réservée aux abonnés, ou une image retirée du site depuis, ne se récupère pas).

### 📊 Statistiques de lecture

Menu de l'app › Statistiques de lecture (⌥⌘S) : articles lus, temps passé à lire, temps de lecture estimé (230 mots par minute) et moyenne par jour, sur 7 jours, 30 jours, 90 jours ou 12 mois, avec un graphique des articles lus par jour (par semaine sur 12 mois) et tes sources les plus lues et les plus actives. Un article compte comme lu une fois ouvert pendant 3 secondes.

- **Limites :** le temps passé sur un article est plafonné à 30 minutes par visite. Seul ce que Flux a enregistré est compté : les ouvertures importées de la version Swift sont incluses, mais rien avant.

### 📴 Lecture hors ligne

Réglages › Flux › *Préparer les articles pour la lecture hors ligne* : après chaque actualisation, Flux télécharge le texte complet et les images de tes articles non lus et de tes favoris (400 au plus), pour que tu les lises sans connexion. Le cache d'images reste sous la taille choisie (de 250 Mo à 5 Go, 1 Go par défaut) : les images les moins récemment utilisées partent d'abord, et un bouton vide le cache. Une pastille **Hors ligne** apparaît dans la barre d'outils quand il n'y a pas de connexion, et Flux actualise tout seul à son retour.

- **Limites :** les articles réservés aux abonnés et les pages impossibles à extraire restent tels que le flux les fournit. La préparation télécharge des données après chaque actualisation, mais seulement pour les articles qui n'ont pas encore leur texte complet.

### 🔔 Notifications et barre des menus

Réglages › Notifications : sois prévenu des nouveaux articles, de tous les flux ou seulement des dossiers, flux, dossiers intelligents et mots-clés du titre que tu choisis. Un clic sur une notification ouvre l'article ; au-delà de trois articles d'un coup, une seule notification les regroupe et ouvre les non-lus. Flux vérifie l'autorisation que lui donne macOS et t'amène dans les Réglages Système quand les notifications sont désactivées. Une option garde Flux dans la **barre des menus** quand tu fermes sa fenêtre : il continue alors d'actualiser et de te prévenir ; ⌘Q le quitte toujours.

- L'actualisation se fait désormais en arrière-plan, au rythme choisi, même fenêtre fermée.
- Dans la barre des menus, un **clic** sur l'icône de Flux affiche les **5 derniers articles non lus** (miniature, titre, source) et en ouvre un d'un clic ; un **clic droit sur un article** permet de le marquer comme lu sans ouvrir Flux. Un **double-clic** sur l'icône ouvre Flux, un **clic droit** affiche le menu (Ouvrir, Actualiser, Quitter).
- **Limites :** pas de notification quand Flux est au premier plan, sauf si tu coches l'option prévue. Les articles masqués ou marqués comme lus par un filtre, les doublons et ceux publiés il y a plus de 48 heures n'en déclenchent pas. Sans l'option de la barre des menus, les notifications n'arrivent que tant que Flux est ouvert (sa fenêtre peut être réduite). Avec l'option, fermer la fenêtre retire aussi Flux du Dock ; un utilitaire qui gère le Dock ou la barre des menus (comme Vorssaint) peut l'en empêcher, quitte-le si Flux reste dans le Dock. Ces réglages sont propres à chaque Mac. La fenêtre des derniers articles montre les 5 articles non lus les plus récents de tous les flux (hors articles masqués et doublons) ; ce nombre n'est pas réglable. Une option de la même page **lance Flux à l'ouverture de session** (avec l'option de la barre des menus, il démarre alors sans ouvrir sa fenêtre) ; elle ne marche que dans l'app installée, et macOS peut t'indiquer qu'un élément d'arrière-plan a été ajouté. macOS ne signale pas les double-clics sur les icônes de la barre des menus : Flux les reconnaît lui-même d'après la vitesse de double-clic réglée sur le Mac, et la petite fenêtre apparaît donc un instant avant l'ouverture de Flux.

### ☁️ Synchronisation entre Mac

Réglages › Synchronisation : active-la sur chaque Mac (même compte iCloud) pour garder synchronisés tes **flux, dossiers, noms personnalisés, règles de filtrage, articles lus, favoris et leurs tags**. Flux écrit un petit fichier d'état par Mac dans `iCloud Drive/Flux/devices/` et fusionne ceux des autres : quand un élément a changé sur les deux Mac, la modification la plus récente l'emporte, élément par élément. **Depuis la 0.8.5, le format de synchro (v2) transporte aussi les dossiers intelligents et n'est pas compatible avec le précédent : mets Flux à jour en 0.8.5 sur tous tes Mac.** D'ici là, des Mac de versions différentes s'ignorent (Flux le signale dans Réglages › Synchronisation) et rien n'est perdu. La version Swift, la 0.8.0 et la 0.8.1 utilisent l'ancien format.

- Non synchronisés : réglages, historique et images.
- **Limites :** iCloud Drive doit être activé ; les changements arrivent aussi vite qu'iCloud Drive transporte les fichiers (en général moins d'une minute). La première fois, macOS peut demander l'autorisation d'accéder à iCloud Drive : accepte, Flux réessaie tout seul.

### 💾 Sauvegarde dans iCloud Drive

Réglages › Sauvegarde : une fois par jour, Flux stocke une copie complète de sa base (flux, dossiers, articles, favoris, tags, règles, historique, réglages) dans un `.zip` placé dans `iCloud Drive/Flux/Sauvegardes/<nom du Mac>/`, en gardant les 3 à 30 dernières. Contrairement à la synchro, supprimer quelque chose ne touche pas aux sauvegardes déjà faites.

- **Restaurer** remplace le contenu actuel au lancement suivant ; le contenu actuel est mis de côté avant.
- **Limite :** les sauvegardes de la version Swift ont un autre format et ne peuvent pas être restaurées ici (utilise plutôt l'import décrit plus bas).

### 🎨 Apparence

L'interface suit le même design que les autres apps de l'auteur (Nuvora, Glypho, Octopus) : une barre latérale pleine hauteur avec un pied (statistiques, réglages, version), une barre d'en-tête, des menus et des dialogues légers. **Système** suit macOS, y compris quand il passe du clair au sombre en cours de journée ; tu peux aussi forcer **Clair** ou **Sombre**. La couleur d'accent est celle de macOS, ou Aurore, Océan, Forêt, Crépuscule, Rose ou Graphite. L'impression et l'export PDF restent en clair.

- **Limites :** l'apparence et la couleur d'accent se règlent sur chaque Mac (pas de synchro) ; il n'y a pas d'éditeur de thème. Les thèmes Sépia, Aube, Noir pur, Nord et Forêt des versions précédentes n'existent plus : un ancien réglage devient Clair ou Sombre, et l'ancienne couleur d'accent la nouvelle la plus proche.

### ⚙️ Réglages

Une seule colonne de sections à déplier : repliée, chacune résume ses valeurs, et Flux retient celles que tu laisses ouvertes.

Apparence (système, clair ou sombre, couleur d'accent), police de l'interface et densité de la barre latérale, police des articles, taille et largeur du texte, nombre de lignes de résumé dans la liste, langue (système, français ou anglais ; « Système » affiche l'anglais si ton Mac n'est pas en français), fréquence d'actualisation, délai avant de marquer comme lu, nettoyage automatique, sensibilité des doublons, préparation hors ligne et taille du cache d'images, archive des favoris, notifications, barre des menus et lancement à l'ouverture de session, résumés automatiques, recherche automatique des mises à jour. Une courte **visite guidée** de Flux s'ouvre au premier lancement (menu de l'app › Découvrir Flux pour la revoir).

## 🧩 Compatibilité

**macOS 14 (Sonoma) ou plus récent**, sur Mac Apple Silicon et Intel. Les résumés par Apple Intelligence demandent macOS 26 et un Mac Apple Silicon.

Formats de flux : **RSS 2.0**, **RSS 1.0 (RDF)**, **Atom** et **JSON Feed**, en `https` ou en `http`.

## 🔐 Autorisations nécessaires

Deux, toutes deux facultatives : les **notifications**, si tu les actives (Flux affiche l'autorisation que lui donne macOS et t'ouvre les Réglages Système) ; et **iCloud Drive**, si tu actives la synchro ou la sauvegarde (macOS le demande une fois). Sinon, Flux n'utilise le réseau que pour télécharger tes flux, leurs articles et leurs images.

## 🔒 Confidentialité

Flux ne collecte rien et n'envoie rien te concernant. Il n'y a ni compte, ni statistiques d'usage, ni suivi. En dehors de la synchro facultative via ton propre iCloud Drive et de la recherche d'une nouvelle version sur GitHub, les seules requêtes réseau vont directement aux sites auxquels tu es abonné : leurs flux, les pages de leurs articles, leurs images et leurs favicons. Seule exception : une vidéo intégrée, où YouTube, Vimeo ou Dailymotion n'est contacté que si tu cliques sur « Lire ». Les résumés sont calculés sur ton Mac par le modèle d'Apple. Tout est stocké sur ton Mac :

- articles, flux, dossiers et réglages : `~/Library/Application Support/io.github.aervorn.flux/flux.sqlite` ;
- miniatures et images : `~/Library/Application Support/io.github.aervorn.flux/images` ; images des favoris archivés : `…/archive` ;
- synchro et sauvegarde (si activées) : `iCloud Drive/Flux/`, stockés dans ton propre iCloud.

## 📥 Installation

1. Télécharge `Flux-x.y.z.dmg` depuis la [dernière version](https://github.com/Aervorn/MacOS_Flux/releases/latest).
2. Ouvre-le et glisse **Flux** sur le dossier **Applications**.
3. Lance Flux depuis ton dossier Applications.

> [!WARNING]
> **Flux n'est pas notarisé par Apple.** Il est signé avec le certificat de son auteur, pas avec un compte Apple Developer payant : macOS le bloque donc à la première ouverture. C'est normal, il suffit de l'autoriser une fois :
>
> 1. Ouvre Flux : macOS indique qu'il ne peut pas le vérifier. Clique sur **Terminé**.
> 2. Ouvre **Réglages Système › Confidentialité et sécurité** et descends jusqu'à la section **Sécurité**.
> 3. À côté du message concernant Flux, clique sur **Ouvrir quand même**, puis confirme avec ton mot de passe.
>
> Sur macOS 14 (Sonoma), tu peux aussi faire Contrôle-clic sur l'app et choisir **Ouvrir**.
>
> Si tu préfères le Terminal : `xattr -dr com.apple.quarantine /Applications/Flux.app`
>
> Tu peux vérifier que le téléchargement est authentique en comparant son empreinte SHA-256 (`shasum -a 256 Flux-x.y.z.dmg`) avec celle indiquée dans les notes de version.

### Tu viens de la version Swift (0.6 et avant) ?

Mettre à jour depuis l'ancienne app installe le nouveau Flux à sa place. Au premier lancement, si Flux retrouve tes anciennes données, il te propose de les **importer** : flux, dossiers, articles, favoris, tags, règles de filtrage et réglages (tes anciennes données sont seulement lues, jamais modifiées). Tu peux aussi lancer l'import plus tard depuis le menu de l'app. L'import n'est proposé que tant que la nouvelle base est vide.

Ton historique et tes temps de lecture sont importés aussi : tes statistiques continuent.

## 🔄 Mettre à jour

Flux recherche une nouvelle version à chaque lancement, puis toutes les 24 heures tant qu'il reste ouvert. S'il y en a une, la ligne **Mises à jour** de la barre latérale l'indique : clique dessus pour lire les nouveautés et l'installer. Rien ne s'installe sans ton accord.

- **Rechercher toi-même** : menu **Flux › Rechercher les mises à jour…**, menu ☰ de la barre d'en-tête, ou **Réglages › Mises à jour**.
- **Couper la recherche automatique** : **Réglages › Mises à jour**. Tu peux toujours lancer une recherche à la main.
- **Fenêtre fermée (barre des menus) ou réduite** : Flux envoie une notification par version, à condition que macOS autorise ses notifications ; clique dessus pour ouvrir la fenêtre de mise à jour.
- **Installation** : la barre latérale montre la progression du téléchargement, puis Flux se relance et revient au premier plan. S'il n'y arrive pas, la ligne devient **Relancer Flux**, sans nouveau téléchargement.

Les mises à jour sont signées : Flux refuse tout fichier qui n'a pas été signé par l'auteur.

## 📝 Historique des versions

### 1.0.0
- Flux passe en **version 1.0** : tout ce qui était prévu au départ est là.
- Nouveau : l'**Accueil** occupe toute la fenêtre, et choisit le nombre d'articles et leur taille pour la remplir sans défiler. Une section vide ne s'affiche plus, et **Voir les … non lus** mène à la suite.
- Nouveau : les **Réglages** tiennent dans une seule colonne de sections à déplier. Repliée, chacune résume ses valeurs, et Flux retient celles que tu laisses ouvertes.
- Nouveau : dans un article, l'**adresse d'un lien** s'affiche en bas à gauche quand tu le survoles, ou quand tu l'atteins avec Tab.
- Correction : après une mise à jour ou la restauration d'une sauvegarde, Flux **revient devant les autres fenêtres**.
- Correction : dans une longue liste, la **poignée de l'ascenseur** était presque invisible ; elle est plus grande et plus contrastée.
- Sécurité : macOS empêche maintenant un autre programme d'injecter du code dans Flux ou de lire sa mémoire.
- Changement : **Tout marquer comme lu** et le choix de la disposition ne sont plus dans la barre d'outils de l'Accueil ; ils restent dans les listes d'articles.
- Limite : c'est la version déjà installée qui relance Flux. En passant à la 1.0.0, il peut donc encore se rouvrir derrière tes fenêtres ; ce sera réglé à partir de la mise à jour suivante.
- Limite : dans une petite fenêtre bien remplie, l'Accueil peut encore défiler.

### 0.14.0
- Nouveau : **Réglages › Mises à jour** montre ta version, la date de la dernière recherche, et permet de couper la recherche automatique. **Rechercher les mises à jour…** est aussi dans le menu **Flux**.
- Amélioration : la barre latérale montre la **progression** du téléchargement d'une mise à jour, et les erreurs sont plus claires.
- Correction : un flux, un dossier ou un tag **supprimé ne revient plus** après 60 jours quand le fichier de synchro d'un ancien Mac est resté dans iCloud Drive.
- Correction : un article **sans date** ne revient plus en « non lu » après son nettoyage.
- Correction : synchroniser, sauvegarder ou restaurer **ne fige plus la fenêtre**.
- Correction : une **sauvegarde abîmée** ou faite par une version plus récente est refusée, au lieu d'empêcher Flux de démarrer.
- Correction : les apostrophes et le signe € s'affichent correctement sur les vieux sites (Windows-1252).
- Amélioration : un flux qui n'a pas changé n'est plus retéléchargé en entier, et Flux travaille moins en arrière-plan.
- Sécurité : protection contre les flux piégés, et barrière supplémentaire autour du contenu des articles.
- Changement : les sauvegardes sont maintenant dans `iCloud Drive/Flux/Sauvegardes`. Pour retrouver les anciennes dans Flux, déplace-les depuis `Sauvegardes Tauri`.
- Limite : un Mac rallumé après plus de 60 jours peut encore faire revenir des éléments supprimés entre-temps sur un autre Mac.

### 0.13.2
- Correction : Flux recherche maintenant une nouvelle version **toutes les 24 heures** tant qu'il reste ouvert, et plus seulement au lancement. Si sa fenêtre est fermée (barre des menus) ou réduite, une **notification** te prévient ; clique dessus pour voir les nouveautés et l'installer.
- Correction : les **notifications** (nouveaux articles, test) pouvaient être envoyées sans jamais s'afficher sur les versions récentes de macOS. Flux passe maintenant par le système actuel d'Apple.
- Correction : en anglais, les tailles (cache d'images, archive des favoris, sauvegardes) s'affichent maintenant en KB, MB et GB au lieu de Ko, Mo et Go.
- Amélioration : la fenêtre de mise à jour indique la version que tu as, et son bouton pour la fermer s'appelle **Plus tard**.
- Limite : la notification demande que celles de Flux soient autorisées dans macOS ; sinon, seule la barre latérale indique la nouvelle version.

### 0.13.1
- Nouveau : **Langue** propose **Système**, qui suit la langue de macOS (français, sinon anglais). L'apparence « Automatique » s'appelle maintenant aussi **Système**.
- Nouveau : supprimer une règle ou un dossier intelligent depuis **Réglages › Filtres** demande une confirmation.
- Amélioration : les messages d'erreur sont plus clairs et s'affichent dans la langue de l'app ; les erreurs de synchro et de sauvegarde sont en rouge.
- Correction : dans Réglages › Lecture, les vignettes de police ne dépassent plus de leur carte à certaines largeurs de fenêtre.
- Limite : certaines erreurs gardent entre parenthèses un détail technique en anglais, fourni par macOS.

### 0.13.0
- Un **look commun** avec mes autres apps (Navloom, Nuvora, Glypho, Vestora) : mêmes boutons, fenêtres, boîte À propos, menus et couleurs.
- Les **Réglages** deviennent un écran complet en colonnes de cartes (Apparence, Lecture, Flux, Filtres, Notifications, Sauvegarde, Synchro) au lieu d'une fenêtre à onglets.
- **Mises à jour** : plus de fenêtre au lancement ; la ligne de la barre latérale affiche un point quand une nouvelle version existe, et les **notes de version** s'affichent dans la langue de l'app.
- Les raccourcis clavier s'affichent sous forme de touches (⌘ ,) dans la barre latérale, et les confirmations apparaissent dans un court message.

### 0.12.0
- Nouveau : **nouveau look**, le même que Nuvora, Glypho et Octopus : une barre latérale pleine hauteur avec des sections en petites capitales et un trait de séparation avant les dossiers intelligents, une barre d'en-tête de 52 px, des menus et des dialogues plus plats, de nouveaux boutons et champs.
- Nouveau : la barre latérale a un **pied** avec Statistiques, Réglages (⌘,), la version (un clic recherche les mises à jour) et un résumé de tes flux.
- Changement : les **thèmes** sont remplacés par une apparence (Automatique, Clair ou Sombre) et une couleur d'accent (macOS, Aurore, Océan, Forêt, Crépuscule, Rose ou Graphite). Sépia, Aube, Noir pur, Nord et Forêt disparaissent ; ton réglage actuel est converti vers le plus proche.
- Correction : **À propos de Flux** dans le menu Flux ouvre maintenant la même fenêtre que celle du menu de l'app, au lieu du panneau standard de macOS. Le menu est aussi traduit, et a **Réglages…** (⌘,).
- Limite : les réglages restent une fenêtre avec une liste à gauche, pas des panneaux côte à côte.

### 0.11.3
- Correction : des **miniatures** manquaient sur certains articles récents, elles reviennent. Quand un site publie son image un peu après l'article, Flux essayait une seule fois puis abandonnait ; il réessaie maintenant à chaque actualisation pendant 3 jours (30 images au plus par actualisation).

### 0.11.2
- Correction : l'**icône du Dock** suit maintenant l'apparence clair / sombre de macOS 26 ou plus récent, y compris quand Flux est fermé et épinglé dans le Dock. C'est désormais une icône Icon Composer avec une variante sombre (l'essai précédent, qui changeait l'image pendant l'exécution, ne marchait pas). macOS 14 et 15 gardent l'icône claire.

### 0.11.1
- Correction : avec **Lancer Flux à l'ouverture de session**, Flux ne démarre plus deux fois à l'ouverture de session (deux icônes dans la barre des menus) : un second Flux s'arrête aussitôt si un autre tourne déjà.
- Correction : l'**icône du Dock** suit maintenant l'apparence clair / sombre de macOS (elle restait claire).

### 0.11.0
- **Lancement à l'ouverture de session** : une nouvelle option dans Réglages › Notifications. Avec **Garder Flux dans la barre des menus**, Flux démarre à l'ouverture de session sans ouvrir sa fenêtre.
- **Fenêtre de la barre des menus** : elle ne liste plus que les articles **non lus**, et un **clic droit** sur un article le marque comme lu sans ouvrir Flux.
- **L'icône du Dock** suit maintenant l'apparence clair / sombre de macOS tant que Flux tourne (l'icône d'une app fermée et épinglée dans le Dock reste claire).
- Échap, ou un clic dans une zone vide de la liste, **désélectionne l'article** : avec *Masquer les articles lus*, on peut maintenant retrouver la vue vide après avoir lu le dernier non lu.
- Le message d'erreur de mise à jour quand il n'y a pas de mise à jour est maintenant traduit.

### 0.10.1
- Correction : la fenêtre des derniers articles de la barre des menus ne s'ouvre plus toute seule quand les flux sont actualisés en arrière-plan.

### 0.10.0
- **Derniers articles depuis la barre des menus** : un clic sur l'icône de Flux affiche les 5 articles les plus récents avec leur miniature et leur source, et en ouvre un d'un clic. Un double-clic sur l'icône ouvre Flux ; le menu passe au clic droit.
- Bouton **Effacer la recherche** (✕) dans le champ de recherche ; Échap le vide aussi.

### 0.9.1
- Correction : avec **Garder Flux dans la barre des menus**, fermer la fenêtre retire aussi Flux du Dock et du sélecteur d'apps (⌘Tab). Il y revient dès que tu rouvres la fenêtre.

### 0.9.0
- **Accueil** : Flux s'ouvre maintenant sur un point du jour avec les chiffres du jour, les sujets repris par plusieurs sources, tes dossiers intelligents et les non-lus des dernières 24 heures.
- **Notifications** des nouveaux articles (tous les flux, ou une sélection de dossiers, flux, dossiers intelligents et mots-clés), avec une actualisation en arrière-plan et une option pour **garder Flux dans la barre des menus** quand la fenêtre est fermée.
- **Résumés par Apple Intelligence**, sur ton Mac, avec le bouton Résumer ou automatiquement (macOS 26, Apple Silicon).
- **Cinq nouveaux thèmes** (Sépia, Aube, Noir pur, Nord, Forêt), thèmes de jour et de nuit en automatique, et choix de la couleur d'accent.
- Correction : une fenêtre agrandie à tout l'écran (sans plein écran) ne se rouvre plus avec une bande vide en haut.

### 0.8.5
- **Dossiers intelligents** : une nouvelle section dans la barre latérale, à côté de « Flux ». Chaque dossier regroupe des articles par mots-clés (dans le titre, n'importe quel mot-clé, mot entier en option). Les articles concernés quittent leur flux et son dossier, mais restent dans Tous et Non lus.
- **Recherche améliorée** : cherche dans le titre, dans le corps de l'article, ou les deux.
- **Lignes de résumé en vue liste** : de 0 à 4 lignes du début de l'article (Réglages), 2 par défaut.
- Corrections : la flèche pour déplier/replier un dossier est maintenant tout à droite de la ligne ; en vue liste, la vignette fait toute la hauteur de la carte.
- ⚠️ **Format de synchro modifié (v2)** pour transporter les dossiers intelligents : mets Flux à jour en 0.8.5 sur **tous** tes Mac. Des Mac de versions différentes ne se voient pas tant qu'ils ne sont pas tous à jour.

### 0.8.1
- **Les erreurs de flux dans la barre latérale** : une pastille d'avertissement apparaît à côté d'un flux qui n'a pas pu être actualisé ; survole-la pour lire le message.
- **Icône et couleur d'un dossier** (clic droit sur un dossier) : symboles, emojis et palette de couleurs.
- **Glisse un flux sur un dossier** (ou sur « Flux » pour le sortir), et un dossier fermé s'ouvre quand tu le survoles pendant le glissement.
- **Vidéos intégrées** (YouTube, Vimeo, Dailymotion) lisibles dans l'article, chargées seulement au clic.
- **Export PDF direct** depuis la barre d'outils de l'article, sans passer par la fenêtre d'impression.
- Le **changement d'adresse d'un flux est maintenant transmis par la synchro** : tes autres Mac gardent les articles et leur état.

### 0.8.0
- **Flux est maintenant construit avec Tauri** (cœur en Rust et interface en React) au lieu de SwiftUI : nouveau look avec un thème sombre, trois dispositions (liste, grille, grille pleine largeur) et des panneaux redimensionnables.
- **Tes données suivent** : le premier lancement propose d'importer tout ce que contenait la version Swift (flux, dossiers, articles, favoris, tags, règles de filtrage, réglages).
- Même format de synchronisation iCloud qu'avant, et une nouvelle sauvegarde quotidienne dans iCloud Drive (dossier séparé : les sauvegardes de la version Swift ne se restaurent pas ici).
- Mises à jour automatiques avec l'updater de Tauri, signées avec une nouvelle clé.
- Tout ce que faisait la version Swift est de retour : statistiques de lecture, lecture hors ligne, archive des favoris, raccourcis à une touche (J/K/M/S/B), sélection multiple, changement d'adresse d'un flux et visite guidée du premier lancement. Les articles similaires sont aussi comparés par le sens, comme avant.
- Le code Swift reste disponible dans le dossier `swift/` et au tag `swift-final`.

### Versions Swift

#### 0.6.0
- **Les tags sous chaque favori** : dans Favoris et dans les vues des tags, chaque article affiche ses tags juste en dessous, sur plusieurs lignes si besoin.
- **Nouvelle option : masquer dans Favoris les articles qui ont un tag** (**Réglages › Général**). Les articles tagués n'apparaissent alors plus que dans la vue de leurs tags.
- Fermer la fenêtre principale ferme maintenant aussi la fenêtre des réglages, qui restait ouverte seule (et elle ne se rouvre plus au lancement suivant).

#### 0.5.1
- Nouvelle icône pensée pour macOS 26 : elle s'adapte aux styles d'icônes clair, sombre, transparent et teinté (plus de bordure sombre dans le Dock en mode sombre).

#### 0.5.0
- **Tags pour les favoris** : clic droit sur des articles › Tags, ou le bouton étiquette de la barre d'outils de l'article. Les tags apparaissent sous Favoris dans la barre latérale.
- **Règles de filtrage sur plusieurs flux** : coche les flux concernés par une règle. Raccourci : clic droit sur un flux › Nouvelle règle de filtrage….
- **Sauvegarde dans iCloud Drive** : une copie complète de Flux chaque jour, et la restauration en un clic (**Réglages › iCloud**).
- **Export PDF et impression** d'un article (bouton de la barre d'outils, ⌥⌘E, ⌘P).
- **Changer l'adresse d'un flux** sans perdre ses articles (clic droit › Modifier l'adresse…).
- Une courte découverte de Flux au premier lancement, et une fenêtre « Nouveautés » après les mises à jour (toutes deux dans le menu **Aide**).
- Menus contextuels plus clairs dans la barre latérale, et l'onglet Général des réglages ne demande plus de défiler.

#### 0.4.0
- Mises à jour automatiques avec [Sparkle](https://sparkle-project.org) : Flux recherche les nouvelles versions une fois par jour (**Flux › Rechercher les mises à jour…**, options dans **Réglages › Général**).
- Bouton « Masquer les articles lus » dans la barre d'outils (aussi dans le menu **Présentation**), pour Tous les articles, les dossiers et les flux.
- Les boutons **Ajouter un flux**, **Nouveau dossier** et **Actualiser** sont maintenant dans la barre latérale.

#### 0.3.1
- Nouveau certificat de signature et nouvel identifiant d'app. Tes flux, articles et favoris sont conservés ; les réglages sont réinitialisés.

#### 0.3.0
- Première version téléchargeable (DMG).
- Synchronisation entre Mac par iCloud Drive : flux, dossiers, noms, règles de filtrage, articles lus et favoris.
- Taille du texte des articles réglable (⌘+ ou ⌘= / ⌘− / ⌘0).
- « Récupérer les articles plus anciens » pour les flux qui ne publient que leurs derniers articles (sites WordPress).
- Les favoris sont conservés quand leur flux est supprimé.
- Regroupement des articles similaires plus fiable, fenêtre des réglages adaptée à son contenu.

#### 0.2
- Prise en charge de JSON Feed, vignettes en plein écran, filtres par mots-clés, archive des favoris et Historique, statistiques de lecture, regroupement des articles similaires de plusieurs sources, réglages en onglets.

#### 0.1
- Première version : flux et dossiers ajoutés à la main, vues liste et vignettes, lecture de l'article complet avec Readability, recherche, sélection multiple, raccourcis façon Reeder, lecture hors ligne, import/export OPML, réglages, français et anglais, mode clair et sombre.

## 🛠️ Compiler depuis les sources

Prérequis : macOS 14 ou plus récent, [Rust](https://rustup.rs) (stable), Node.js et [pnpm](https://pnpm.io), et les outils en ligne de commande de Xcode (pour `swiftc`). Les résumés demandent le SDK de macOS 26 (Xcode 26 ou plus récent) ; avec un SDK plus ancien, Flux se compile sans eux.

```bash
git clone https://github.com/Aervorn/MacOS_Flux.git
cd MacOS_Flux
pnpm install
pnpm tauri dev      # lance l'app en développement
```

`cargo test -p flux-core` lance les tests du cœur Rust, `pnpm check:i18n` vérifie que les deux langues ont les mêmes textes et que chaque erreur est traduite, `pnpm lint:css` vérifie que les styles utilisent les variables communes d'`aervorn-ui`. `pnpm tauri build` compile l'app ; aucun compte développeur Apple ni certificat n'est nécessaire.

```
crates/flux-core/   cœur Rust sans Tauri : base, flux, filtres, articles similaires, synchro, sauvegarde
src-tauri/          coque Tauri : commandes, fenêtre, mises à jour, notifications, bundle
src-tauri/swift/    ponts Swift : résumés par Apple Intelligence, notifications
src/                interface React (composants, lecteur, textes fr / en)
swift/              l'ancienne app SwiftUI (conservée pour mémoire)
Design/             icône de l'app et fond du DMG
scripts/            make-dmg.sh (release), setup-updater-key.sh, check-i18n.mjs
```

Pour fabriquer un DMG comme ceux publiés, `scripts/make-dmg.sh` compile l'app universelle, vérifie sa signature et crée l'image disque, `latest.json` (mises à jour Tauri) et `appcast.xml` (Sparkle, pour les versions Swift). Il faut [create-dmg](https://github.com/create-dmg/create-dmg), un certificat de signature dont le nom est défini en haut du script, et la clé de mise à jour créée une fois par `scripts/setup-updater-key.sh`.

## 🤝 Contribuer et signaler un problème

Les signalements de bugs, les idées et les pull requests sont les bienvenus !

- **Un flux qui se charge mal ?** [Ouvre une issue](https://github.com/Aervorn/MacOS_Flux/issues/new) avec l'adresse du flux, ta version de macOS, ce que tu attendais et ce qui s'est passé. Une capture d'écran aide beaucoup.
- **Une idée ?** Ouvre d'abord une issue pour en discuter.
- **Une pull request ?** Garde-la centrée sur un seul changement. Les textes de l'interface sont dans `src/locales/fr.json` et `src/locales/en.json` : tout nouveau texte doit exister dans les deux.

## ⚠️ Avertissement

Flux est fourni **« tel quel », sans aucune garantie**. L'auteur ne peut être tenu responsable d'une perte de données ou de tout autre dommage. Tu l'utilises à tes propres risques.

Flux n'est affilié à aucun des sites dont tu lis les flux. Les articles, images et logos appartiennent à leurs auteurs respectifs.

## 📄 Licence

Flux est distribué sous [licence MIT](LICENSE).

Les composants tiers (Readability.js, polices, bibliothèques) et leurs licences sont listés dans [NOTICE.md](NOTICE.md).
