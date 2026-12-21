# Gestion de la maison

Application personnelle de gestion des stocks, des courses, des menus et des recettes.

## Données et synchronisation

Les modifications sont enregistrées localement dans le navigateur. Elles sont partagées entre appareils uniquement quand vous appuyez sur le nuage, grâce à une base Cloudflare D1 et un Worker dans `cloudflare-sync/`. L’application ne synchronise rien automatiquement à l’ouverture ni pendant l’édition.

Les données partagées sont accessibles à toute personne qui connaît le lien de l’application ; le Worker ne demande pas de mot de passe. Le dépôt et le site GitHub Pages sont publics. Une sauvegarde JSON reste disponible avec le bouton 💾.

## Publier le site

Le workflow GitHub Actions `.github/workflows/pages.yml` construit l’application depuis `application-pc/` et la publie automatiquement sur GitHub Pages à chaque mise à jour de `main`.

## Worker Cloudflare

Le Worker et le schéma D1 sont dans `cloudflare-sync/`. Pour publier le Worker :

```sh
pnpm dlx wrangler deploy --config cloudflare-sync/wrangler.jsonc
```

La base D1 `gestion-de-la-maison` contient un seul état JSON partagé. Elle est séparée des autres bases Cloudflare du compte.

