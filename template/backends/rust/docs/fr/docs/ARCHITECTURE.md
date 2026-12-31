# Architecture

## API Rust

Ce monolithe modulaire utilise une seule crate. `main.rs` délègue à `cli/`.
`bootstrap/mod.rs` acquiert les ressources, `bootstrap/app.rs` assemble les
routeurs et `bootstrap/server.rs` gère le cycle de vie HTTP. Garder les paramètres
dans `config/` et assembler les documents des routes dans `openapi/`.

Chaque `modules/<fonctionnalité>/mod.rs` expose un point d’entrée limité.
Déclarer les routes, les quotas, les extracteurs Axum, les conversions HTTP
et les DTO Utoipa dans `presentation/`. Partager les DTO HTTP communs dans
`contracts/`. Enregistrer le routeur dans `bootstrap/app.rs` et son document
dans `openapi/mod.rs`. Les modules n’importent pas leurs voisins.

- `shared/domain/` porte la règle d’adresse vérifiée utilisée par l’identité et
  les utilisateurs. Les règles propres à un module vont dans son `domain/`.
- `application/use_cases/` regroupe les opérations à raison d’une par fichier.
  Définir les ports dans `application/ports.rs` et les implémenter dans
  `infrastructure.rs`. Les fournir lors de l’assemblage du module.
- `shared/presentation/` regroupe le socle HTTP, la conversion des sessions et
  les quotas. La normalisation réseau et CORS précèdent les contrôles métier.
  Les requêtes preflight, les sondes et OpenAPI restent hors quotas applicatifs.
  Les logs utilisent les métadonnées des routes reconnues.

L’extracteur Better Auth rejette les sessions absentes (401). `get_current_user`
et `list_users` refusent les adresses non vérifiées (403). `list_users` valide
les paramètres bornés (400) et appelle `UsersReader` après autorisation.
`SeaOrmUsersReader` exécute la recherche littérale paramétrée, insensible à la
casse, avec un tri stable par ID. Il lit une ligne supplémentaire pour détecter
la page suivante. Le cas d’usage construit le curseur. Une lecture en échec ou un
profil incomplet reste une erreur serveur (500). Le handler traduit un échec ou
un délai dépassé de `check_readiness` en 503. Garder les statuts HTTP et les
détails techniques hors du code applicatif.

`cargo test --locked --test architecture` compile le domaine et les cas d’usage
isolément avec la bibliothèque standard. Le test détecte les dépendances à Axum,
SeaORM, aux adaptateurs et aux autres modules. Tester les décisions sans base,
puis exercer les adaptateurs et l’API publique en intégration.

`shared/infrastructure/auth` envoie la vérification, bloque la connexion non vérifiée
avant émission de session et conserve un succès opaque pour les doublons.
L'adaptateur vérifie expiration stricte et redirections autorisées. Argon2 conserve
les octets du mot de passe ; HIBP vérifie les nouveaux mots de passe en
staging/production. La connexion reste indépendante de HIBP. Un reset refusé
consomme le lien. PostgreSQL partage les quotas atomiques et leurs pannes ferment
l'accès. L'adresse vient du socket ; un reverse proxy partage donc son quota.

`shared/infrastructure/database` possède les entités SeaORM et l'exécuteur SQLx ;
`migrations/` contient les versions SQL immuables. Le serveur vérifie l'historique ;
seule la commande explicite applique les migrations. SQLite reste réservé aux
tests jetables. L'arrêt attend les emails puis ferme PostgreSQL.

Le frontend utilise le SDK Better Auth et les DTO OpenAPI. `pnpm api:generate`
exporte Utoipa, génère les types HTTP avec openapi-typescript et les validateurs
de réponse avec Orval ciblant Zod 4, sans base ni SMTP. `lib/api/contracts.ts`
expose ces validateurs et les types d’identité déduits. Les queries identité et
utilisateurs valident les réponses réussies avant leur mise en cache par TanStack
Query ; les erreurs HTTP conservent leur traitement existant. `openapi-fetch`
reste le client typé. La validation des formulaires appartient à leur fonctionnalité.

`packages/contracts` possède les contraintes partagées et types de pagination,
`packages/i18n` les traductions et chemins, et `packages/ui` les primitives.
Le web n'importe jamais le serveur. Les types du SDK d'auth restent séparés de
l'inventaire OpenAPI upstream.

## Fonctionnalités web

Dans `apps/web/src/routes`, déclarer les URL, paramètres, métadonnées et contrôles
d’accès. Le groupe `(auth)` ne crée aucun segment d’URL. `app/` contient les
layouts, les gardes de navigation et les pages qui assemblent les fonctionnalités.
Le tableau de bord réunit le résumé du compte et la liste des utilisateurs.
Le tableau est remonté lorsque l’identifiant de l’utilisateur change.

Regrouper les parcours par fonctionnalité dans `features/<nom>/`. La connexion,
l’inscription, la réinitialisation du mot de passe, la vérification de l’email
et les actions de session partagent leur code dans `features/auth/shared/`.
Assembler les fonctionnalités dans l’application ou les routes. Une fonctionnalité
n’importe ni ses voisines ni la structure de l’application.

- Les conteneurs relient les hooks aux props typées des vues. Les vues et leurs
  composants affichent ces données et transmettent les événements. Définir un
  composant par fichier TSX, y compris pour les primitives UI. Importer les
  composants composés par leurs points d’entrée publics.
- Les hooks gèrent les abonnements, formulaires, interactions et la navigation.
  Placer les calculs purs dans le `lib/` de la fonctionnalité, les hooks génériques
  dans `src/hooks/` et les clients, le cache et le routage partagés dans `src/lib/`.
- `queries/` regroupe les lectures et clés de cache. `mutations/` porte les écritures
  et leurs effets sur le cache. Vérifier `result.error` de Better Auth. Seules les
  transitions d’identité réussies vident le cache privé avant la navigation.

## Modules de code cohérents

Extraire les responsabilités au sein de leur fonctionnalité ou infrastructure.
Regrouper les modules cohérents dans des dossiers nommés et préserver les points
d’entrée publics. Le contrôle de taille complète celui des dépendances :
`pnpm size:check` avertit au-delà de 300 lignes par fichier et rejette les fichiers
au-delà de 500. La politique commune se trouve dans `packages/config/source-size.mjs` ;
toute exception doit être bornée et justifiée.
