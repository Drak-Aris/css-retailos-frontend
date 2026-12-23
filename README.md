# C.S.S RetailOS — Frontend

Interface web de gestion de boutique assistée par IA (produits, stocks, tableau de bord, paramètres).
React 19 + TypeScript + Vite, sans dépendance UI externe (CSS maison basé sur les tokens Figma).

Le frontend **ne contient aucune donnée simulée** : tout vient du backend
[css-retailos-backend](#backend) (Node.js + NestJS + PostgreSQL, dans Docker). Sans backend démarré, les pages affichent
« Serveur injoignable » ; avec une base vide, elles affichent des états vides.

## Démarrage

**Prérequis : le backend tourne sur `http://localhost:8080`** (voir [Backend](#backend)).

```bash
git clone https://github.com/Drak-Aris/css-retailos-backend.git
cd css-retailos-backend
docker compose up -d --build     # API + PostgreSQL sur http://localhost:8080/api
```

À l'inscription : adresse **@gmail.com**, mot de passe robuste (ex. `Boutique#2026`) confirmé, pays **Cameroun**.

**Option A — avec Docker (Node non requis)**

```bash
git clone https://github.com/Drak-Aris/css-retailos-frontend.git
cd css-retailos-frontend
docker compose up        # installe les dépendances puis lance le serveur (1er démarrage : ~1 min)
```

**Option B — avec Node.js ≥ 20.19 (ou 22.12+) installé**

```bash
git clone https://github.com/Drak-Aris/css-retailos-frontend.git
cd css-retailos-frontend
npm install
npm run dev
```

Puis ouvrir <http://localhost:5173> et créer un compte via « Inscrivez-vous ».

Avec Docker, les autres commandes s'exécutent dans le conteneur, par exemple
`docker exec -it cssretailos_front npm run build`. Arrêt : `docker compose down`.

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement (HMR) |
| `npm run build` | Vérification TypeScript (`tsc -b`) + build de production dans `dist/` |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Vérification des types |

### Variable d'environnement (facultative)

| Variable | Défaut | Description |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:8080/api` | URL de base de l'API. À définir dans un fichier `.env` (voir `.env.example`) uniquement si l'API n'est pas sur ce port. Redémarrer le serveur de dev après modification. |

## Architecture

```
src/
├── assets/figma/        22 SVG exportés de Figma (seuls assets graphiques utilisés)
├── styles/              figma-tokens.json (extrait de node.json) → tokens.css (clair/sombre)
├── types/               Contrats DTO partagés avec le backend (auth, catalog, dashboard, settings)
├── services/            apiClient (fetch typé vers l'API, erreurs normalisées) et un service par domaine
├── context/             AuthContext, ThemeContext (clair/sombre/système), ToastContext
├── components/          layout/ (AppShell, Sidebar, Topbar), ui/, catalog/, settings/, motion/
├── pages/               Login, Signup, Dashboard, Products, Stocks, settings/ (3 onglets)
└── routes/              router.tsx (routeur de données), loaders.ts (données de chaque page), guards.tsx
```

Chaque page déclare un *loader* (`src/routes/loaders.ts`) : toutes ses données sont récupérées **avant**
son affichage (la page précédente reste visible, la barre de progression en haut indique le chargement).

Routes : `/login`, `/signup`, `/dashboard`, `/products?q=&category=`, `/stocks?page=`,
`/settings/profile`, `/settings/configuration`, `/settings/preferences`.


## Backend

Le contrat complet (29 endpoints, DTO, règles métier, erreurs, schéma PostgreSQL, code NestJS de base,
procédure de test de bout en bout et recette en 25 étapes) est dans **`backend_specs.md`**, à la racine du dépôt backend (`css-retailos-backend`).

En bref :
- API NestJS sur `http://localhost:8080` (`docker compose up -d --build` dans le dépôt backend, aucun Node requis), toutes les routes sous `/api`, JSON camelCase ;
- PostgreSQL 17 dans un conteneur du même `docker compose` ;
- CORS autorisant `http://localhost:5173` ; erreurs au format `{ "message": "..." }` en français ;
- jeton `Authorization: Bearer <token>`, `401` pour un jeton absent ou invalide (déconnexion automatique côté front).

### Port 8080 déjà occupé

Backend : `API_PORT=8081` dans son `.env`. Frontend : créer `.env` avec `VITE_API_URL=http://localhost:8081/api`
(voir `.env.example`), puis relancer les deux. Ces fichiers `.env` restent locaux (non versionnés).

## Journal des modifications

Toutes les étapes du projet, l'état final et les vérifications sont décrits dans [`CHANGELOG.md`](CHANGELOG.md).
