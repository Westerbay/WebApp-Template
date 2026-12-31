# Développement

## Démarrage local

Utiliser Node.js 24.22.1 et pnpm 12.11.2. Copier `.env.example` vers un `.env` local ;
ne jamais versionner ni partager le vrai fichier.

```bash
pnpm install --frozen-lockfile
pnpm dev:infra
pnpm db:migrate
pnpm dev
```

Les ports par défaut sont web 3000, API 3001 et PostgreSQL 5433.
`pnpm run setup` démarre l’infrastructure et applique les migrations protégées ;
il ne crée pas de données de test. `pnpm dev:down` arrête les services sans
supprimer le volume de la base.

`pnpm dev` génère les traductions avant de démarrer Vite, l’API Nest et la
surveillance des traductions. Un échec de génération bloque leur démarrage ;
les modifications suivantes des catalogues sont régénérées automatiquement.
Conserver pnpm comme point d’entrée commun des commandes de développement.
`pnpm store prune` supprime les paquets inutilisés du cache partagé de pnpm,
sans nettoyer les compilations.

Le `compose.yml` standard reste à la racine ; les stacks optionnelles et de test
sont dans `infra/compose/`. Les scripts d’infrastructure sont dans `scripts/infra/` ;
utiliser les commandes pnpm de la racine comme points d’entrée. Conserver `.mjs`
pour les fichiers structurés, l’orchestration des processus et le nettoyage des
ressources ; Bash convient aux courtes étapes de CI propres au shell.
`pnpm tooling:test` vérifie le lanceur optionnel sans Docker (son faux exécutable
POSIX est ignoré sous Windows). Les suites d’intégration, E2E et d’observabilité
nécessitent Docker et nettoient uniquement leurs propres ressources temporaires.

## Langues et chemins publics

Modifier `packages/i18n/messages/<locale>.json` pour les messages UI et email,
et `packages/i18n/routing.json` pour les chemins publics. Les langues supportées
et celle par défaut sont dans `packages/i18n/project.inlang/settings.json`.
Les routes internes et chemins API restent anglais. Reconstruire les types
générés après une modification des catalogues :

```bash
pnpm --filter @workspace/i18n build
```

## Contrôles et API générée

```bash
pnpm check
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm docs:check
pnpm project:check
pnpm boundaries:check
pnpm boundaries:test
pnpm test:integration
pnpm test:e2e
```

Les E2E écrivent les captures mobiles et résultats JUnit dans
`output/playwright/<locale>/`. Un échec navigateur enregistre aussi
`auth-failure.png` lorsque la page est disponible. Les exécutions E2E échouées
sur la CI téléversent les diagnostics disponibles sous `e2e-diagnostics`, conservés
sept jours ; les télécharger depuis les artefacts de l’exécution du workflow.

Les contrôles rapides ne nécessitent aucune base. L’intégration et les E2E
utilisent leurs propres infrastructures temporaires et nécessitent Docker ;
installer leur navigateur avec
`pnpm --filter @workspace/api exec playwright install chromium`.
`docs:check` valide les liens documentaires ; `project:check` vérifie les
frontières et la configuration. L’étape `boundaries:check` compile les packages
via Turbo pour disposer des exports générés dès la première exécution.
Dependency-cruiser résout ensuite les imports avec les exports du workspace et
les alias TypeScript web.
Le fichier d’outillage `scripts/tsconfig.boundaries.json` hérite des alias web
et fournit l’URL de base requise par le résolveur. Les imports source non résolus
font échouer le contrôle, sauf les ressources CSS URL de Vite. Exécuter
`boundaries:test` pour exercer les dépendances refusées et autorisées dans des
fixtures isolées. Après modification de contrôleurs ou DTO Nest, exécuter
`pnpm api:generate` et inclure le schéma API et les types du client web générés.
`pnpm api:check` vérifie les dérives sans base ni connexion SMTP.

`pnpm project:check` vérifie aussi les composants TSX via l’AST TypeScript.
Dans les vues et composants, transmettre les données et les actions par props.
Le contrôle refuse les appels directs à `fetch` et les imports des clients HTTP
ou des requêtes métier. `pnpm tooling:test` exerce les règles TSX.

Le frontend valide les réponses de `/api/me` et `/api/users` avant leur mise en
cache. `apps/web/src/lib/api/contracts.ts` réutilise directement les schémas Zod
partagés de Nest ; les projets Nest n’installent pas Orval et ne régénèrent pas
ces schémas depuis OpenAPI.

## Données locales et email

Les commandes de migration et de données de test refusent staging, production
et les bases distantes ou non vérifiées. Activer le mode fixture localement
avant de lancer :

```bash
pnpm db:seed -- --scenario auth
pnpm db:seed -- --all
pnpm db:seed -- --scenario auth --clean
```

Le scénario auth fournit deux comptes de référence et 60 profils d’exemple.
Sa configuration est dans `apps/api/src/seeds/auth/fixtures.config.ts`.
Nettoyer les fixtures avec l’ancienne configuration avant de modifier leurs ID
ou leur nombre ; le nettoyage reconnaît uniquement ses propres enregistrements.
La migration initiale est une base auth uniquement et ne s’applique pas aux
bases issues d’un ancien historique de migrations.

Les emails de développement vont dans Mailpit sur SMTP 1025, avec une interface
sur `http://localhost:8025`. Le SMTP de production exige des identifiants, un
expéditeur et TLS explicites. Le SMTP de staging est activé explicitement et
utilise une liste exacte de destinataires autorisés. Les nouveaux mots de passe
sont vérifiés avec Have I Been Pwned uniquement en staging et production ;
autoriser le HTTPS sortant vers `api.pwnedpasswords.com` dans ces environnements.
Développement et tests restent hors ligne.

## Réutilisation de la pagination par curseur

Définir la réponse et la requête bornée dans `packages/contracts`, utiliser un
ordre stable unique et `limit + 1` lignes avec `createCursorPage` dans l’API,
puis régénérer OpenAPI. Dans le web, utiliser `useCursorInfiniteQuery`, inclure
taille de page et filtres dans la clé de requête, et transmettre le signal
d’annulation. La fonctionnalité utilisateurs est l’exemple fonctionnel.

## Observabilité et santé

Les logs de développement sont lisibles ; staging et production imposent du
JSON sur stdout. Les réponses portent `x-request-id`. Les logs HTTP omettent
en-têtes, corps, cookies, tokens et données personnelles. La liveness ne contacte
pas les dépendances ; la readiness vérifie PostgreSQL et Valkey s’il est activé.
Configurer la confiance proxy uniquement pour une chaîne de proxies vérifiée.

La stack d’observabilité optionnelle fournit quatre dashboards Grafana, des
logs Loki, des métriques Prometheus, une sonde de readiness et des règles
d’alerte initiales :

```bash
pnpm logs:up
pnpm dev:logs
pnpm logs:check
pnpm logs:test
pnpm logs:down
```

Voir [OBSERVABILITY.md](OBSERVABILITY.md) pour la démonstration autonome, l’accès
réseau aux métriques, le périmètre des dashboards, l’intégration en production
et les procédures d’alerte. Alloy intègre les exportateurs PostgreSQL et Valkey
indépendamment de l’API. Les statistiques SQL PostgreSQL sont activées par
défaut dans la stack d’observabilité. Les procédures d’installation et de
diagnostic sont dans [POSTGRESQL-PERFORMANCE.md](POSTGRESQL-PERFORMANCE.md).

## Quotas partagés optionnels

L’API de base ne nécessite pas Valkey. Démarrer son service local indépendant,
puis activer l’API avec `VALKEY_ENABLED=true` et une `VALKEY_URL` de boucle
locale. Garder `VALKEY_NAMESPACE` distinct par application et environnement,
et identique entre réplicas. Le service local est éphémère et sans
authentification ; un Valkey déployé nécessite un accès et une disponibilité
gérés par la plateforme.

```bash
pnpm valkey:up
pnpm valkey:test
pnpm valkey:down
```

Valkey activé est requis au démarrage et pour la readiness. Un échec de
contrôle de quota renvoie 503. Les limites Better Auth et sessions restent
dans PostgreSQL.

## Worktrees Git

```bash
pnpm worktree:create
pnpm worktree:remove
pnpm worktree:check
```

La création et la suppression acceptent un nom de branche interactivement ou
en argument. Les chemins sont dans le répertoire ignoré `.worktree/` du checkout
principal. La création utilise une branche locale existante ou en démarre une
nouvelle depuis le HEAD du checkout principal. La suppression doit être exécutée
hors du worktree cible et conserve sa branche ; Git refuse les worktrees modifiés
ou verrouillés. Les dépendances et fichiers d’environnement locaux ne sont pas
copiés dans un nouveau checkout.

## Réparer le gestionnaire de paquets

Le projet impose pnpm 12.11.2. En 12.4.1, l'installation propre à pnpm pouvait
écraser son exécutable natif en écrivant un alias partageant le même fichier par
un lien physique. Chaque commande pouvait ensuite invoquer `pnpm dlx` en boucle,
sans atteindre les scripts du projet. Restaurer seulement le binaire en gardant
la version concernée ne supprimait pas le risque de récidive.
[L'implémentation 12.11.2](https://github.com/pnpm/pnpm/blob/v12.11.2/pnpm/crates/cli/src/cli_args/setup.rs)
remplace les alias de manière atomique.

Si pnpm bloque avant toute sortie du projet, l'arrêter avec Ctrl+C. Depuis un
checkout actualisé utilisant Node 24.22.1, exécuter les commandes suivantes pour
réparer la sélection de Corepack et l'installation autonome. Avec nvm,
sélectionner d'abord Node avec `nvm use 24.22.1`. npm et Corepack doivent être
accessibles dans `PATH`.

```bash
node --version # v24.22.1
corepack install --global pnpm@12.11.2
corepack pnpm --version # 12.11.2
npx --yes --package=pnpm@12.11.2 pnpm self-update 12.11.2
corepack enable pnpm
hash -r # bash/zsh
pnpm --version # 12.11.2
pnpm run docs:check
```

L'étape `npx` lance un pnpm neuf sans passer par le lanceur défectueux. Ne pas
utiliser `corepack pnpm self-update` : pnpm refuse cette opération sous Corepack.
Sur macOS/Linux, `type -a pnpm` liste les installations concurrentes si la dernière
vérification échoue encore. Ne pas supprimer les caches Cargo ou volumes de base
pour réparer pnpm.

Utiliser `pnpm run setup` pour l'infrastructure et les migrations de l'application ;
`pnpm pm setup` configure le gestionnaire de paquets lui-même. Garder alignés la
version du projet, le minimum moteur, le lockfile, le contrôleur et les versions CI.

## Conformité HTML

Installer Java 17+ et Chromium, puis lancer le même contrôle HTML que la CI :

```bash
pnpm --filter web exec playwright install chromium
pnpm test:html
```

Le Nu Html Checker épinglé valide les réponses SSR brutes et les documents
Chromium hydratés ci-dessous pour chaque langue configurée. Le HTML des e-mails
vient du vrai moteur de rendu avec des destinataires et liens fictifs. Aucune
base, aucun serveur SMTP ni vrai fichier d’environnement n’est utilisé. Les
requêtes API navigateur inconnues sont bloquées ; le tableau utilise des
réponses synthétiques.

| Routes                   | États                                                                                                          |
| ------------------------ | -------------------------------------------------------------------------------------------------------------- |
| Connexion et inscription | Formulaires SSR et hydratés                                                                                    |
| Demande de vérification  | Formulaire SSR et hydraté                                                                                      |
| Résultat de vérification | Résultat SSR et hydraté, succès ou lien invalide                                                               |
| Demande de mot de passe  | Formulaire SSR et hydraté ; erreur de validation et confirmation après navigation cliente                      |
| Nouveau mot de passe     | Formulaire SSR et hydraté ou erreur sans jeton                                                                 |
| Tableau de bord          | Coquille initiale ; tableau rempli, vide, erreur API du tableau, erreur d’identité et redirection sans session |
| Route inconnue           | Réponse HTTP 404 et résultat hydraté                                                                           |

Le test navigateur compare son inventaire aux routes de la configuration des
langues. Compléter les deux lors d’un ajout. Les projets Nest vérifient les
e-mails de vérification et de mot de passe via le rendu serveur React ; les projets Rust
utilisent leur moteur Rust. Le contrôle du template source vérifie les deux
backends. La CI lance aussi la commande dans les six archives générées.

Les erreurs font échouer la commande sans filtrage ; les avertissements restent
informatifs. Le HTML produit, les traces et échecs navigateur restent dans
`output/html-check/run-*/`, ignoré par Git. Captures et documents générés ne sont
pas des ressources source. Ce contrôle vérifie la conformité HTML, pas la
compatibilité Gmail/Outlook/Apple Mail.

## Taille du code et organisation des modules

`pnpm size:check` avertit au-delà de 300 lignes de code par fichier et échoue
au-delà de 500. ESLint avertit aussi au-delà de 50 lignes par fonction
JavaScript/TypeScript. Les lignes vides et commentaires ne comptent pas ; les
chaînes et le contenu JSX restent du code. Les types API, validateurs et
traductions générés sont exclus. La politique commune et les éventuelles
exceptions bornées et justifiées appartiennent à `packages/config/source-size.mjs`.
Aucune exception n’est actuellement nécessaire.

Le contrôle passe par `pnpm project:check` et `pnpm check` dans la CI. Il couvre
JavaScript, TypeScript, Rust et CSS, y compris les scripts et tests maintenus.
Il fonctionne dans les dépôts Git comme dans les archives de projet extraites ;
sans métadonnées Git, le parcours exclut dépendances, builds et caches.

La taille signale une responsabilité à revoir, sans prouver le respect du SRP.
Garder les extractions chez leur propriétaire et regrouper les implémentations
cohérentes dans des dossiers nommés. Préserver les points d’entrée, cycles de vie
et transactions ; éviter les fragments numérotés et les dossiers plats sans cohésion.
