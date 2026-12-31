# Instructions pour les agents

Lire `docs/CONTEXT.md`, puis les documents utiles. Inspecter Git et préserver les
modifications existantes. Chercher les contrats et leurs consommateurs avant d'ajouter du code partagé.
`apps/api` possède le runtime Rust, l'auth, les entités SeaORM et les migrations SQLx.
`apps/web` ne doit jamais importer le serveur. Les contraintes frontend et types de
pagination appartiennent à `packages/contracts`, les DTO HTTP et validateurs Zod
générés à OpenAPI Rust, et les primitives à `packages/ui`.
Ne jamais lire/modifier de vrais fichiers d'environnement ou secrets. Ne jamais
migrer, réinitialiser ou remplir une base distante, partagée ou non vérifiée.
Ne pas committer, pousser ou déployer sans autorisation explicite. Ajouter une
migration plutôt que modifier une version appliquée ; aucun DDL automatique au démarrage.
Vérifier le diff et les documents pertinents. Pour l'auth : `pnpm check`,
`pnpm test:integration`, `pnpm test:e2e`. Respecter `docs/DESIGN.md` pour l'interface.

## Organisation des modules

Garder les modules de l’API indépendants. Placer les règles d’accès et erreurs
métier typées dans `domain/`, les cas d’usage et leurs ports dans `application/`,
les entrées-sorties concrètes dans `infrastructure.rs` et la traduction HTTP dans
`presentation/`. Assembler les adaptateurs à l’enregistrement du module et dans
`bootstrap/`. Réserver `shared/` aux règles et outils communs. Distinguer une
indisponibilité d’un refus d’accès. Garder les causes techniques hors des DTO publics.

Dans `apps/web/src`, assembler les fonctionnalités dans `app/` et déclarer les
routes dans `routes/`. Regrouper les parcours dans `features/<nom>/`, les fonctions
pures dans le `lib/` local, l’état React et les actions dans `hooks/`, les lectures
dans `queries/` et les écritures dans `mutations/`. Relier les hooks aux vues par
des conteneurs et des props typées. Définir un composant par fichier TSX, y compris
dans `packages/ui`. Préserver les exports publics du package.

Après un déplacement, exécuter `pnpm project:check` et vérifier le comportement
existant aux points d’entrée publics. Tester les échecs, les droits et l’invalidation
du cache.

Dans la crate, utiliser `application/use_cases/` et `application/ports.rs`.
Lancer `cargo test --locked --test architecture` depuis `apps/api` pour vérifier
les dépendances du domaine et des cas d’usage. Conserver les DTO HTTP communs
dans `contracts/` et l’assemblage des routes dans `bootstrap/app.rs`.

Exécuter `pnpm size:check` après une extraction. Plus de 300 lignes de code par
fichier déclenche un avertissement ; plus de 500 fait échouer le contrôle.
ESLint avertit au-delà de 50 lignes par fonction. Le code généré est exclu.
Toute exception doit être bornée et justifiée dans `packages/config/source-size.mjs`.
Extraire par responsabilité chez son propriétaire, avec des dossiers nommés
pour les modules cohérents plutôt que des fragments mécaniques.
