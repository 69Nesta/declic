# Déclic

Application web installable, utilisable hors ligne, pour résoudre un Rubik's Cube 3×3 en comprenant chaque geste.
Vite + React, aucune autre dépendance.

- `npm run dev` : développement
- `npm run build` puis `npm run preview` : version finale, avec le mode hors ligne
- `npm test` : résout 5000 mélanges, vérifie les explications et la lecture des couleurs

## Mettre en ligne

La caméra, le mode hors ligne et l'installation exigent une adresse **HTTPS** (ou `localhost`).
Lance `npm run build`, puis publie le dossier `dist` sur n'importe quel hébergeur statique. Un sous-dossier convient.
La version du cache est calculée à chaque build : les téléphones se mettent à jour tout seuls.

## Fichiers

- `src/lib/cube.js` : modèle du cube, mouvements, vérification
- `src/lib/solver.js` : méthode couche par couche et raison de chaque geste
- `src/lib/scan.js` : lecture des couleurs à la caméra, sur l'appareil uniquement
- `src/lib/view.js` : rendu 3D
- `src/screens/` : un fichier par écran
- `src/lessons.jsx` : texte des leçons
