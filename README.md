# FACTION

Jeu de cartes en ligne à deux joueurs. Trois factions, des parties par code ou via « Combat », et des victoires privées comme publiques qui comptent au classement.

Le détail du combat, du lore et des 60 cartes est dans [le document de conception](docs/GAME_DESIGN.md).

## Développement local

Prérequis : Node.js 20.9+ et Docker.

```sh
npm ci
npx supabase start
npx supabase status -o env
```

Utiliser les valeurs locales `API_URL`, `ANON_KEY` et `SERVICE_ROLE_KEY` pour renseigner respectivement les trois variables de [.env.example](.env.example) dans un fichier local non suivi. La clé de service est **uniquement serveur**. En local, Supabase ne demande pas de confirmation d’e-mail.

```sh
npm run dev
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

L’E2E utilise deux comptes locaux uniques contre l’application en cours d’exécution. Il est possible d’utiliser un Chromium déjà installé via `FACTION_CHROME` et de changer l’URL via `FACTION_TEST_URL`.

Le créateur de cartes conserve les propositions et leurs illustrations en privé. Pour modérer les propositions, ouvrir `/admin` et saisir le mot de passe défini dans la variable serveur `ADMIN_PASSWORD`. Exporter `ADMIN_PASSWORD` et `NEXT_PUBLIC_SUPABASE_ANON_KEY` pour lancer le scénario E2E d’administration.

## Supabase hébergé et Vercel

1. Se connecter au [tableau de bord Supabase](https://supabase.com/dashboard/sign-in), puis créer un projet dédié. Appliquer les migrations dans `supabase/migrations/` via l’API de gestion Supabase.
2. Renseigner sur Vercel `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` et `SUPABASE_SERVICE_ROLE_KEY`. Seules les deux premières sont publiques.
3. Dans Supabase Auth, définir l’URL Vercel du site et ses redirections autorisées. Pour cette bêta, désactiver la confirmation e-mail : les joueurs s’identifient par pseudo et mot de passe. L’adresse technique dérivée du pseudo n’est pas une boîte e-mail ; il n’y a pas de récupération de mot de passe par e-mail.
4. Déployer depuis le dépôt Git. Ne pas inclure les scans de recherche locaux dans le déploiement.

Le serveur valide et lance les actions de jeu, tandis que la base garde les états complets privés. Realtime transporte uniquement des notifications propres à chaque joueur ; celui-ci recharge sa vue limitée. Les délais sont rattrapés côté serveur à la prochaine requête si les deux joueurs ont quitté la page. La récompense quotidienne se renouvelle à minuit UTC.

Les illustrations originales peuvent être déposées dans `public/cards/<ID>.webp` (par exemple `BP1.webp`). En attendant, le cadre affiche un visuel neutre. Aucun artwork Eredan n’est servi.
