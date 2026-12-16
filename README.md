# Otoroshi City

La gateway [Otoroshi](https://github.com/MAIF/otoroshi) dessinée comme une ville en briques, en 3D, dans le navigateur.
Les habitants sont des requêtes, les bâtiments sont des extensions, les services protégés sont sous des dômes.
On visite librement, on ouvre chaque bâtiment, on ajoute ou retire des extensions, on lâche des suspects, et
l'onglet Apprendre propose des leçons pas à pas (clés, mTLS, WAF, quotas, IA, pannes) puis un défi Black Friday.

Glisser pour se déplacer, Cmd ou Ctrl + glisser pour tourner, molette pour zoomer. Le bouton `?` liste tous les gestes.

## Lancer en local

```
npm ci --ignore-scripts
npm test
npm run build
npx serve dist   # ou tout serveur statique
```

Le site est un fichier `index.html` et un `app.js`, sans serveur ni base de données.

## Déploiement

`.github/workflows/pages.yml` construit la ville et la publie sur GitHub Pages à chaque push sur `main`.
Réglage à faire une seule fois : Settings, Pages, Source = GitHub Actions.

## Ce que le jeu dit du produit

Les réponses des contrôles (401, 403, 404, 429...) et les comportements par défaut viennent de la documentation et du
code d'Otoroshi. Les chiffres du mode gestion sont des valeurs de jeu, pas des mesures. Si un fait est faux, ouvrez
une issue avec le lien de la documentation.

## Contribuer

Les contenus (bâtiments, menaces, disparitions, scénarios) vivent dans `game/content/` et `game/xdata/` en JSON.
`npm run validate` vérifie les références croisées, la source obligatoire et la durée des animations.
Règles de base : aucune information inventée sur le produit, une source pour chaque fait, pas de marque tierce,
pas de personne réelle. Un guide complet pour contribuer avec un assistant IA arrive dans une prochaine PR.

## Licences et crédits

Code : Apache-2.0 (voir `LICENSE`). Personnages : Kenney, CC0 (`docs/LICENSE-Kenney.md`). Polices : Dela Gothic One et
Zen Kaku Gothic New, licence OFL. Moteur 3D : three.js, MIT. Le logo Otoroshi appartient à ses auteurs.
