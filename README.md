# Déclic

**Résoudre un cube 3×3 en comprenant chaque geste, au lieu de réciter des formules.**

Déclic s'installe sur l'écran d'accueil du téléphone et fonctionne sans connexion.

![Le scanner, le but d'une étape et un geste expliqué](docs/apercu.png)

## Ce que fait l'app

- **Scanner** : montre les six faces à la caméra. Une face présentée de travers est redressée automatiquement. La saisie à la main reste possible.
- **Résoudre** : chaque étape commence par une animation du but à atteindre. Ensuite, chaque geste est montré en boucle, avec sa raison : « on referme, le coin revient se coller à l'arête, ils forment une paire ».
- **Lecture automatique** : la solution se déroule seule, à la vitesse choisie, avec une pause après chaque action, chaque étape ou seulement à la fin.
- **Essayer sans l'aide** : cherche toi-même. L'indice donne d'abord l'idée, puis le geste si tu insistes.
- **Apprendre** : dix leçons, de « un cube, ce sont des pièces » jusqu'aux derniers coins, avec des cas au hasard pour s'entraîner.
- **Cube libre** : manipule un cube virtuel et demande la suite quand tu es bloqué.

Les images de la caméra sont analysées sur l'appareil. Elles ne sont ni gardées ni envoyées.

## La méthode

Une résolution couche par couche, en sept étapes : croix blanche, coins blancs, couche du milieu, croix jaune, puis arêtes du haut, position des coins et orientation des coins.

Elle demande environ 125 gestes en moyenne, une fois fusionnés les gestes consécutifs d'une même face. Un solveur optimal ferait bien plus court, mais personne ne pourrait suivre son raisonnement. Ici, chaque geste doit pouvoir s'expliquer.

L'app suppose les couleurs standard : blanc opposé à jaune, vert à bleu, rouge à orange.

## Lancer le projet

```sh
git clone git@github.com:69Nesta/declic.git
cd declic
npm install
npm run dev
```

| Commande | Effet |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` | Version finale dans `dist/` |
| `npm run preview` | Sert `dist/`, avec le mode hors ligne |
| `npm test` | Résout 5000 mélanges, vérifie les explications et la lecture des couleurs |

## Mettre en ligne

Publie le contenu de `dist/` sur n'importe quel hébergeur statique, à la racine ou dans un sous-dossier. L'adresse doit être en **HTTPS** : la caméra, l'installation et le mode hors ligne en dépendent.

Le cache reçoit une nouvelle version dès que le contenu du build change. Les téléphones se mettent donc à jour sans rien régler.

**Installer sur le téléphone**
- iPhone : dans Safari, Partager, puis « Sur l'écran d'accueil ».
- Android : bouton « Ajouter à l'écran d'accueil » dans l'app.

## Organisation du code

Vite et React, sans autre dépendance à l'exécution. Le rendu 3D, le solveur et le scanner sont écrits à la main.

| Fichier | Rôle |
| --- | --- |
| `src/lib/cube.js` | Modèle du cube, mouvements, détection des cubes impossibles |
| `src/lib/solver.js` | Les sept étapes et la raison de chaque geste |
| `src/lib/scan.js` | Lecture des couleurs |
| `src/lib/view.js` | Rendu 3D sur canvas |
| `src/lessons.jsx` | Texte des leçons |
| `src/screens/` | Un fichier par écran |
| `src/sw.js`, `vite.config.js` | Mode hors ligne |

## Licence

[MIT](LICENSE)
