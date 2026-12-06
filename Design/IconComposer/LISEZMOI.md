# Calques pour Icon Composer

Calques de l'icône de Flux pour Icon Composer (macOS 26), tirés de `../make_icon.py`.
Tous sur le même canevas de 1024 × 1024, à pleine taille : ils se superposent sans réglage.

| Fichier | Contenu | Réglage dans Icon Composer |
|---|---|---|
| `1-fond.svg` | Dégradé orange → rose, plein cadre | Calque du fond (ou couleur de fond : #FFB054 → #E8336B) |
| `2-ondes.svg` | Point et deux premières ondes, blancs | Opacité 100 % |
| `3-onde-pale.svg` | Troisième onde, blanche | Opacité 38 % (l'onde qui s'estompe) |

Pas de coins arrondis, d'ombre ni de reflet : macOS les ajoute lui-même.

## Version Tauri

L'icône utilisée par l'app Tauri est `src-tauri/icons/AppIcon.icon` (copie de `swift/Flux/AppIcon.icon` avec une variante sombre du fond via `fill-specializations`). Elle est déclarée dans `bundle.icon` de `src-tauri/tauri.conf.json` ; macOS 26 choisit la variante clair / sombre tout seul.
En mode sombre, le fond devient gris-violet foncé et les ondes (calques `2-ondes` et `3-onde-pale`) prennent le dégradé orange → rose du fond clair, via `fill-specializations` sur chaque calque. En clair, elles restent blanches.
