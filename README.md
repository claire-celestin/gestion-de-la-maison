# Gestion de la maison

Application personnelle de gestion des stocks, des courses, des menus et des recettes.

## Données

Les données sont enregistrées automatiquement dans le stockage local du navigateur sur cet ordinateur. Elles ne sont envoyées à aucun service en ligne et ne se synchronisent pas avec le téléphone. Pour les sauvegarder, cliquez sur le bouton 💾 en haut de l’application et téléchargez le fichier JSON. Le même bouton permet de restaurer une sauvegarde.

`initial-data.js` fournit les données de départ lorsqu’un navigateur ne possède encore aucune donnée. Il ne remplace pas un état local déjà enregistré.

## Générer les fichiers statiques

Dans le dossier `application-pc/`, exécuter :

```sh
npm run build
```

Les fichiers sont générés dans `application-pc/dist/`.

