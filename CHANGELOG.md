# Journal des modifications — css-retailos-frontend

Historique de toutes les actions réalisées sur le frontend et sur la documentation du backend, de la plus récente
à la plus ancienne. Chaque étape a été validée par `npx eslint src`, `npx tsc --noEmit` et `npm run build`
(exécutés dans le conteneur Docker `cssretailos_front`, Node n'étant pas installé sur la machine).

---

## Démarrage pour un collaborateur

Seul **Docker Desktop** est nécessaire : ni Node ni Python sur la machine.

```bash
# 1. Backend (API NestJS + PostgreSQL)
git clone https://github.com/Drak-Aris/css-retailos-backend.git
cd css-retailos-backend
docker compose up -d --build          # API sur http://localhost:8080/api (1er démarrage : quelques minutes)

# 2. Frontend (dans un autre dossier)
git clone https://github.com/Drak-Aris/css-retailos-frontend.git
cd css-retailos-frontend
docker compose up                     # http://localhost:5173 (1er démarrage : ~1 min)
```

Ouvrir <http://localhost:5173> → « Inscrivez-vous » :
- une adresse **@gmail.com** ;
- un mot de passe robuste, par exemple `Boutique#2026` ;
- pays **Cameroun**.

| Situation | Que faire |
|---|---|
| Le port 8080 est déjà pris sur la machine | Backend : `API_PORT=8081` dans son `.env`. Frontend : créer `.env` avec `VITE_API_URL=http://localhost:8081/api`, puis relancer les deux. |
| « Serveur injoignable » sur toutes les pages | Le backend n'est pas démarré, ou il n'écoute pas sur le port attendu. |
| Erreur `vite:command-lock` | Ne pas lancer `npm run dev` dans le conteneur : `docker compose up` démarre déjà Vite. |
| Commandes de développement | `docker exec -it cssretailos_front npm run lint` · `npm run build` · `npx tsc --noEmit` |

Ces `.env` sont **locaux** : ils sont exclus par `.gitignore` et ne sont jamais poussés. Sans eux, les deux projets
utilisent 8080 par défaut et se trouvent tout seuls.

## État final du frontend

- **Stack :** React 19 + TypeScript + Vite, React Router 7 (routeur de données), CSS maison basé sur les tokens Figma
  (thèmes clair et sombre). Aucune bibliothèque d'interface externe.
- **Aucune donnée simulée :** tout vient de l'API (`src/services/apiClient.ts`, `http://localhost:8080/api` par défaut).
- **Chargement des pages :** chaque page charge toutes ses données avant de s'afficher (`src/routes/loaders.ts`).
  - Un `401` déconnecte l'utilisateur et le renvoie sur `/login`.
  - Une autre erreur affiche « Impossible de charger cette page » avec un bouton « Réessayer ».
- **Écrans :**
  - Connexion et Inscription ;
  - Dashboard : indicateurs, utilisation de l'IA, meilleurs produits, insights, historique repliable ;
  - Produits : catalogue, recherche, filtres, photos ;
  - Stocks : inventaire, ajustements, assistant IA ;
  - Paramètres : profil, configuration IA, préférences ;
  - fenêtre d'aide du bouton FAQ.
- **Saisies vérifiées en direct** (`src/utils/validation.ts`) :
  - e-mail Gmail uniquement ;
  - mot de passe robuste, avec confirmation à l'inscription ;
  - noms, téléphone, longueurs maximales, bornes numériques ;
  - pays Cameroun uniquement.

  Le backend applique les mêmes règles (`backend_specs.md` §0.1).
- **Contrat avec le backend :** `backend_specs.md`, identique dans les deux dépôts.

---

## 2026-12-23 — Vérification finale avant push

Contrôles réalisés sur la copie de travail, sans rien commiter ni pousser.

- **Simulation d'un clone neuf** : copie des seuls fichiers qui seront poussés (149 suivis ou nouveaux, sans `.env`,
  `node_modules` ni `dist`) dans un dossier vide, puis, dans un conteneur `node:24-slim` vierge :
  - `npm install` OK ;
  - `npm run lint` OK ;
  - `npm run build` OK ;
  - l'application construite appelle `http://localhost:8080/api`, le port par défaut du backend.
- **Communication réelle avec le backend en marche** (`cssretailos_api`, port 8081 sur ce poste, via les `.env`
  locaux), contrôlée sans créer aucune donnée :
  - préflight CORS depuis `http://localhost:5173` → `204` + `Access-Control-Allow-Origin: http://localhost:5173` ;
  - `GET /api/auth/me` sans jeton → `401 {"message":"Session expirée. Veuillez vous reconnecter."}` ;
  - inscription avec `test@yahoo.fr` → `422 « Seules les adresses @gmail.com sont acceptées. »` ;
  - inscription avec le pays `FR` → `422 « Seul le Cameroun est disponible pour le moment. »`.
- **Spécifications :** `backend_specs.md` est identique dans les deux dépôts. `prompt.md` diffère : la version à jour
  est celle du backend.
- **README** : ajout du clonage et du démarrage du backend, des règles d'inscription (Gmail, mot de passe, Cameroun),
  de la marche à suivre si le port 8080 est occupé, et d'un lien vers ce journal.
- **Ce journal** est finalisé : guide de démarrage, état final, modifications faites hors de ces sessions.

## Modifications présentes dans le dépôt mais réalisées en dehors de ces sessions

Repérées dans la copie de travail (`git diff`) ; elles correspondent aux sections 17 à 20 de `backend_specs.md`,
ajoutées en même temps que le backend. Elles compilent et passent le lint.

- **Assistant IA** (`AssistantPanel.tsx`, nouveau `src/components/catalog/assistant.css`, styles déplacés depuis `stocks.css`) :
  - historique de la conversation rechargé (`GET /assistant/messages?limit=30`) ;
  - pièce jointe envoyée avec la question (`POST /files`, puis `fileId`) ;
  - modifications proposées par l'IA, avec boutons « Confirmer » et « Refuser » (`POST /assistant/actions/:id/confirm|reject`).
- **Insights du Dashboard** (nouveau `src/components/dashboard/InsightsPanel.tsx`) :
  - analyse rédigée par Gemini, ou calculée sans modèle IA si celui-ci n'est pas disponible ;
  - bouton d'actualisation (`GET /dashboard/insights`, `POST /dashboard/insights/refresh`).
- **Photos de produits** :
  - envoi depuis la fenêtre produit, 10 Mo maximum (`POST /products/:id/image`) ;
  - affichage sur les cartes (`imageUrl`), icône générique sinon.
- **Client HTTP :** `apiClient.ts` accepte maintenant les envois de fichiers (`FormData`).
- **Types et styles** :
  - nouveau type d'activité `ai_chat` ;
  - DTO `AssistantActionDto`, `UserFileDto`, `InsightsDto` ;
  - `ui.css` importé dans `main.tsx` pour que les styles communs soient présents sur toutes les pages.


## 2026-12-23 — Historique des activités repliable (Dashboard)

- **`src/pages/DashboardPage.tsx`** : nouveau composant `ActivityTimeline` pour la carte « Historique des activités ».
  - Affiche **4 activités** au départ au lieu de toutes (le backend en renvoie jusqu'20).
  - **« Afficher plus »** ajoute 4 activités à chaque clic ; il disparaît quand tout est affiché.
  - **« Réduire »** revient aux 4 premières ; il apparaît dès que la frise est agrandie.
  - Compteur « X sur Y activités », annoncé aux lecteurs d'écran.
  - Les boutons n'apparaissent que s'il y a plus de 4 activités ; l'état vide est inchangé.
- **`src/pages/dashboard.css`** : pied de la frise (`.timeline__more`, `.timeline__count`) et apparition en fondu
  des activités ajoutées, désactivée si l'utilisateur a choisi de réduire les animations.
- Aucun changement côté backend.

## 2026-12-23 — Fenêtre d'aide du bouton FAQ

- **Nouveau `src/components/layout/HelpModal.tsx`** : le bouton FAQ (point d'interrogation de la barre du haut) ouvre
  une fenêtre flottante qui présente la plateforme simplement :
  - « Ce que vous pouvez faire » : Dashboard, Produits, Stocks, Assistant IA, Paramètres, avec leurs icônes ;
  - « Bien démarrer en 3 étapes » ;
  - « Questions fréquentes » dépliables : statuts de stock, tokens, confidentialité des données ;
  - boutons « Contacter le support » (ouvre Paramètres › Profil utilisateur, où se trouve la carte Support) et « J'ai compris ».
- Fenêtre construite sur la modale existante : fermeture avec Échap, clic à l'extérieur ou ×, focus clavier gardé
  dans la fenêtre, thèmes clair et sombre.
- **`Topbar.tsx`** : le bouton FAQ ouvre cette fenêtre au lieu de mener à la page « Service client » (bientôt disponible),
  qui reste accessible depuis la barre latérale.
- **`layout.css`** : styles de la fenêtre (`.help*`).
- Aucun appel au backend : le contenu est fixe, côté frontend.

## 2026-12-22 — Confirmation du mot de passe et pays limité au Cameroun

- **Inscription** (`src/pages/SignupPage.tsx`) :
  - nouveau champ **« Confirmer le mot de passe »**, vérifié en direct ;
  - messages : « Confirmez votre mot de passe. » / « Les mots de passe ne correspondent pas. » ;
  - modifier le mot de passe revérifie la confirmation déjà saisie ;
  - la confirmation reste dans le navigateur : elle n'est **jamais envoyée** à l'API (`SignupRequestDto` inchangé) ;
  - exemples de saisie adaptés au Cameroun : ville « Douala », commune « Akwa ».
- **Pays** (`src/pages/formUtils.ts`) :
  - la liste ne contient plus que **Cameroun (`CM`)**, présélectionné à l'inscription ;
  - les autres pays sont supprimés (France, Belgique, Suisse, Canada, Luxembourg, Maroc, Sénégal, Côte d'Ivoire, Tunisie) ;
  - la fenêtre « Adresse » du profil (`ProfileModals.tsx`) présélectionne aussi le Cameroun si aucun pays n'est enregistré.
- **`backend_specs.md` §0.1** :
  - le backend n'accepte que `country = "CM"`, avec le message « Seul le Cameroun est disponible pour le moment. » ;
  - la confirmation du mot de passe est notée comme vérifiée par le front uniquement ;
  - recette §13.6, étape 1 adaptée.
- **`prompt.md`** : la règle « pays CM uniquement » est ajoutée aux exigences.
- **Nouveau fichier** : `CHANGELOG.md` (ce journal).

## 2026-12-22 — Vérification en direct des saisies

- **Nouveau `src/utils/validation.ts`** : toutes les règles de saisie au même endroit.
  - **E-mail :** uniquement `@gmail.com`, partie avant le @ de 6 à 30 caractères (lettres, chiffres, points),
    sans point au début, à la fin ou doublé ; envoyé en minuscules.
  - **Mot de passe à l'inscription :** 8 à 64 caractères, une majuscule, une minuscule, un chiffre,
    un caractère spécial, aucun espace.
  - **Mot de passe à la connexion :** seulement obligatoire, pour ne pas dévoiler la règle.
  - **Prénom et nom :** 2 à 50 caractères (lettres, accents, espaces, apostrophes, tirets).
  - **Téléphone :** facultatif, 8 à 15 chiffres, `+` autorisé au début.
- **Nouveau `src/components/ui/PasswordChecklist.tsx`** : liste des critères du mot de passe, qui passent au vert
  pendant la frappe. Son style est dans `ui.css` (`.pw-checklist`).
- **Formulaires** :
  - fonctionnement commun : un champ est vérifié dès qu'on le quitte, puis à chaque frappe tant qu'il est en erreur ;
  - fichiers : `SignupPage.tsx`, `LoginPage.tsx`, `ProfileModals.tsx` (informations personnelles et adresse),
    `ProductFormModal.tsx` ;
  - longueurs maximales (`maxLength`) sur les champs texte, y compris `StockAdjustModal.tsx` ;
  - produit : prix limité à 1 000 000 000 FCFA, quantité et seuil d'alerte à 1 000 000, pour éviter un dépassement
    en base (erreur 500).
- **Code retiré :** l'ancien contrôle d'e-mail générique (`EMAIL_RE`) dans `formUtils.ts` et `ProfileModals.tsx`.
- **`backend_specs.md`** :
  - nouveau §0.1 « Règles de saisie », avec chaque règle et son message exact ;
  - §1.1, §1.2, §4.3 et §6.2 renvoient au §0.1 ;
  - recette §13.6 adaptée ;
  - exemple NestJS : un validateur dédié par champ (`GmailRule`, `StrongPasswordRule`), car plusieurs `@Matches`
    sur un même champ s'écraseraient.
- **`prompt.md`** : le backend doit appliquer lui-même ces règles, avec les tests correspondants dans le Lot B1.

## 2026-12-22 — Backend en Node.js (NestJS) au lieu de Python

- **`backend_specs.md`** :
  - stack : **Node.js 24 + NestJS 11 (TypeScript) + Prisma 6 + PostgreSQL 17** ;
  - **tout dans Docker** (service `db` + service `api`), aucun Node ni Python sur la machine ;
  - §14 réécrit : `docker-compose.yml`, `Dockerfile.dev`, `package.json`, arborescence, commandes
    `docker compose exec api …`, variables d'environnement, schéma Prisma, liste de contrôle ;
  - code obligatoire pour être compatible avec le frontend : erreurs en français `{ message, details? }`,
    `401` (jamais `403`), CORS, corps JSON jusqu'à 4 Mo (Express limite à 100 Ko par défaut) ;
  - mode watch par sondage (pour détecter les modifications depuis Windows) ;
  - toutes les mentions de Python, FastAPI et uv supprimées.
- **Nouveau `prompt.md`** : consignes complètes pour l'instance Claude du backend (contraintes, exigences de
  compatibilité, lots B1 à B4, validation après chaque lot).
- **Frontend** :
  - `apiClient.ts` accepte aussi le format d'erreur natif de NestJS (`message` sous forme de tableau) ;
  - le README indique que la spec se trouve dans le dépôt backend.

## 2026-12-22 — Environnement Python avec uv (remplacé depuis par Node.js)

- `backend_specs.md` : environnement uv avec Python 3.12.14 (`pyproject.toml`, `uv.lock`, commandes `uv run`).
  Cette version a été remplacée par la stack Node.js ci-dessus.

## 2026-12-22 — Suppression des données simulées : branchement sur l'API réelle

- **Supprimé :** le dossier `src/mocks/` (comptes et données de démonstration) et le mode simulé du client HTTP.
- **`src/services/apiClient.ts`** :
  - appels HTTP uniquement, vers `http://localhost:8080/api` par défaut (`VITE_API_URL` facultatif) ;
  - messages d'erreur en français selon le code de statut ;
  - format d'erreur FastAPI toléré.
- **`AuthContext.tsx`** : la session n'est effacée que sur un `401`, plus quand le serveur est simplement injoignable.
- **Base vide** :
  - Dashboard : « — » quand il n'y a pas de données, graphique IA en tokens avec échelle automatique,
    messages d'états vides ;
  - types de `dashboard.ts` rendus nullables ;
  - message « aucune offre » dans l'achat de tokens.
- **Configuration et documentation** : `.env.example` réduit à `VITE_API_URL` ; README sans compte de démonstration.
- **`backend_specs.md` enrichi** :
  - calculs réels du Dashboard ;
  - consommation de tokens par l'assistant ;
  - avatars stockés sur disque ;
  - §13 : tests en direct avec le frontend et recette en 25 étapes ;
  - §14 : implémentation (initialement FastAPI).

## 2026-12-22 — Spécifications frontend pour le backend

- `backend_specs.md` §13 : comment lancer les deux projets ensemble, appels déclenchés par chaque écran, valeurs
  envoyées par le frontend, messages d'erreur affichés.

## 2026-12-22 — Préparation au clonage

- `docker-compose.yml` : le conteneur lance automatiquement `npm install` puis `npm run dev` sur le port 5173.
  Il ne faut donc plus lancer `npm run dev` à la main dans le conteneur, sinon l'erreur `vite:command-lock` apparaît.
- `.gitignore` : `.env` et `.env.*` exclus, sauf `.env.example`.
- README : section « Démarrage » réécrite (avec ou sans Node).

## 2026-12-21 — Audit UX et micro-lots UX-1 à UX-3

- **Audit UX/UI complet** et création de `backend_specs.md` (liste de tous les endpoints).
- **UX-1** :
  - correction du changement de thème : la couleur des textes suit enfin le thème ;
  - couleurs sémantiques (action, succès, alerte, danger), relief des cartes, boutons d'action plus lisibles.
- **UX-2** :
  - Dashboard plus proche de la maquette Figma ;
  - paramètres cohérents ;
  - composant `EmptyState` pour les listes vides ;
  - voile pendant le rechargement.
- **UX-3** : hiérarchie typographique, contours de focus et effets de survol homogènes.

## 2026-12-21 — Chargement des données et paramètres

- Routeur de données React Router avec des *loaders* : chaque page ne s'affiche qu'une fois **toutes** ses données
  chargées, avec une page d'erreur « Réessayer ».
- Correction des onglets Paramètres (Profil utilisateur, Configurations, Préférences système) qui ne répondaient pas.
- Suppression de l'icône de message dans le profil utilisateur.

## 2026-12-21 — Lots 1 à 3 (plan `figma-exports/plan.md`)

- **Lot 1 :**
  - tokens de design extraits de Figma (`tokens.css`, clair et sombre) et 22 icônes SVG ;
  - contextes thème et authentification ;
  - pages Connexion et Inscription.
  - Corrections demandées : pas d'image d'accueil, moitié droite claire, vraies icônes œil et œil barré,
    pas de cadre blanc à l'inscription.
- **Lot 2 :**
  - enveloppe de l'application (barre latérale, barre du haut, notifications, animations) ;
  - pages Dashboard, Produits, Stocks ;
  - barre de chargement en haut de page ;
  - interface réduite et frise d'activités espacée.
- **Lot 3 :** les 3 onglets Paramètres, sélecteur de thème, accessibilité clavier, endpoints listés dans le README.
