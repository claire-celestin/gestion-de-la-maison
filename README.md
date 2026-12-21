# Gestion de la maison

Assistant domestique pour suivre les stocks, organiser les courses, planifier les menus et cuisiner les recettes de son carnet.

## Structure

- `netlify-deploy/` contient l’application et sa fonction Netlify de synchronisation.
- `netlify-deploy/initial-data.js` contient l’état actuel de l’application comme données de départ pour un navigateur vierge. Une installation qui a déjà des données locales les conserve.
- Le dépôt est privé, car cet état contient l’inventaire et les listes personnelles du foyer.

## Build local

Dans `netlify-deploy/` :

```sh
pnpm install --frozen-lockfile
pnpm run build
```

La sortie statique est générée dans `netlify-deploy/dist/`.

## Déploiement Netlify depuis GitHub

Configurer `netlify-deploy/` comme répertoire de base du projet Netlify. Le fichier `netlify.toml` y définit la commande de build, le répertoire publié et la fonction de synchronisation.


