# C.S.S RetailOS — Frontend

Interface web de gestion de boutique assistée par IA (produits, stocks, tableau de bord, paramètres).
React 19 + TypeScript + Vite, sans dépendance UI externe (CSS maison basé sur les tokens Figma).

## Démarrage

Aucune configuration ni backend n'est nécessaire : par défaut l'application utilise une API simulée
dans le navigateur (`VITE_USE_MOCK=true`), avec des données de démonstration.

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

Puis ouvrir <http://localhost:5173> et se connecter avec le compte de démonstration
**`demo@retailos.fr` / `demo1234`** (ou créer un compte via « Inscrivez-vous »).

Avec Docker, les autres commandes s'exécutent dans le conteneur, par exemple
`docker exec -it cssretailos_front npm run build`. Arrêt : `docker compose down`.

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement (HMR) |
| `npm run build` | Vérification TypeScript (`tsc -b`) + build de production dans `dist/` |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Vérification des types |

### Variables d'environnement (`.env`, voir `.env.example`)

| Variable | Défaut | Description |
| --- | --- | --- |
| `VITE_USE_MOCK` | `true` | `true` : API simulée dans le navigateur (`src/mocks`). `false` : appels HTTP réels. |
| `VITE_API_URL` | `/api` | URL de base de l'API backend (ex. `http://localhost:8080/api`). |

En mode mock, les données sont persistées dans le `localStorage` du navigateur
(clés `retailos.mock.*` ; les supprimer réinitialise les données de démonstration).

## Architecture

```
src/
├── assets/figma/        22 SVG exportés de Figma (seuls assets graphiques utilisés)
├── styles/              figma-tokens.json (extrait de node.json) → tokens.css (clair/sombre)
├── types/               Contrats DTO partagés avec le backend (auth, catalog, dashboard, settings)
├── services/            apiClient (fetch typé + mode mock) et un service par domaine
├── mocks/               Implémentation simulée de chaque endpoint (même contrat que l'API réelle)
├── context/             AuthContext, ThemeContext (clair/sombre/système), ToastContext
├── components/          layout/ (AppShell, Sidebar, Topbar), ui/, catalog/, settings/, motion/
├── pages/               Login, Signup, Dashboard, Products, Stocks, settings/ (3 onglets)
└── routes/              router.tsx (routeur de données), loaders.ts (données de chaque page), guards.tsx
```

Chaque page déclare un *loader* (`src/routes/loaders.ts`) : toutes ses données sont récupérées **avant**
son affichage (la page précédente reste visible, la barre de progression en haut indique le chargement).

Routes : `/login`, `/signup`, `/dashboard`, `/products?q=&category=`, `/stocks?page=`,
`/settings/profile`, `/settings/configuration`, `/settings/preferences`.

## Contrat backend attendu

Les endpoints ci-dessous sont exactement ceux appelés par `src/services/*.ts` ; les types
référencés sont définis dans `src/types/*.ts`. Le mock (`src/mocks/*.mock.ts`) en est l'implémentation
de référence (validations, codes d'erreur, effets de bord).

### Conventions

- **Base URL** : `VITE_API_URL`. Corps JSON (`Content-Type: application/json`), dates en ISO 8601 UTC.
- **Authentification** : `Authorization: Bearer <accessToken>` sur toutes les routes sauf `/auth/login` et `/auth/signup`.
  Le jeton est conservé côté client dans `localStorage` (`retailos.token`).
- **Montants** : entiers en FCFA (XOF), sans décimales.
- **Erreurs** : statut HTTP ≥ 400 et corps `{ "message": "Texte lisible par l'utilisateur" }`
  (le message est affiché tel quel). Codes utilisés : `401` (non authentifié / session expirée),
  `404` (ressource introuvable), `409` (conflit : e-mail ou SKU déjà utilisé), `422` (validation).
- **CORS** : autoriser l'origine du frontend (`http://localhost:5173` en développement) et l'en-tête `Authorization`.

### Authentification — `auth.service.ts`

| Méthode | Endpoint | Corps | Réponse |
| --- | --- | --- | --- |
| POST | `/auth/login` | `LoginRequestDto` `{ email, password }` | `AuthResponseDto` `{ accessToken, user: UserDto }` — `401` si identifiants invalides |
| POST | `/auth/signup` | `SignupRequestDto` `{ firstName, lastName, email, password (≥ 8), address, city, district, country (ISO 3166-1 alpha-2) }` | `AuthResponseDto` — `409` si e-mail déjà utilisé |
| GET | `/auth/me` | — | `UserDto` — `401` si jeton invalide (le client se déconnecte) |
| POST | `/auth/logout` | — | `204` |

`UserDto` : `id, firstName, lastName, email, address?, city?, district?, country?, phone?, bio?, storeName?, postalCode?, taxId?, avatarUrl?, createdAt`.

### Produits — `catalog.service.ts`

| Méthode | Endpoint | Corps / paramètres | Réponse |
| --- | --- | --- | --- |
| GET | `/products?search=&category=` | `search` : recherche insensible à la casse et aux accents sur nom + SKU ; `category` : égalité stricte | `ProductDto[]` |
| GET | `/products/categories` | — | `string[]` (catégories distinctes, triées) |
| POST | `/products` | `ProductInputDto` `{ sku, name, category, price, quantity, alertThreshold }` | `ProductDto` — `409` si SKU existant |
| PUT | `/products/{id}` | `ProductInputDto` | `ProductDto` |
| DELETE | `/products/{id}` | — | `204` |

`ProductDto` : `id, sku, name, category, price, quantity, alertThreshold, status, updatedAt`.
`status` est **calculé par le serveur** (`StockStatus`) :

| `status` | Règle |
| --- | --- |
| `out` | `quantity = 0` |
| `critical` | `quantity ≤ alertThreshold / 2` |
| `low` | `quantity ≤ alertThreshold` |
| `normal` | sinon |

### Stocks & assistant — `catalog.service.ts`

| Méthode | Endpoint | Corps / paramètres | Réponse |
| --- | --- | --- | --- |
| GET | `/stocks/summary` | — | `StockSummaryDto` `{ totalReferences, criticalAlerts (critical + out), monthlyMovement (somme nette des mouvements sur 30 j) }` |
| GET | `/stocks?page=1&pageSize=5` | pagination 1-indexée, tri par urgence (`out`, `critical`, `low`, `normal`) puis nom | `PageDto<ProductDto>` `{ items, page, pageSize, total }` |
| POST | `/stocks/{productId}/adjustments` | `StockAdjustmentDto` `{ delta (entier ≠ 0, négatif = sortie), reason: restock \| sale \| correction \| loss, note? }` | `ProductDto` mis à jour — `422` si le stock deviendrait négatif |
| POST | `/assistant/messages` | `{ content: string }` | `AssistantMessageDto` `{ id, role: "assistant", content, createdAt }` |

Effets de bord attendus d'un ajustement : enregistrer un `StockMovementDto`, ajouter une activité
`inventory` au dashboard et, si le produit passe en `critical`/`out`, créer une notification.

### Dashboard & notifications — `dashboard.service.ts`

| Méthode | Endpoint | Réponse |
| --- | --- | --- |
| GET | `/dashboard` | `DashboardDto` `{ kpis, aiUsage, topProducts, activities }` |
| GET | `/notifications` | `NotificationDto[]` `{ id, title, body, read, createdAt }` (15 plus récentes) |
| POST | `/notifications/read-all` | `204` |

- `kpis` (`DashboardKpisDto`) : `estimatedRevenue`, `revenueTrend: number[6]`, `avgResponseHours`,
  `responseTimeChangePct`, `responseTrend: number[6]`, `nextStockoutDate`, `stockoutRisk: low | medium | high`.
- `aiUsage` : `AiUsagePointDto[]` `{ label, value (0–100), predicted }` — points réels puis prédictions.
- `topProducts` : `TopProductDto[]` `{ productId, name, unitsSold }` (4 premiers).
- `activities` : `ActivityDto[]` `{ id, kind: inventory | ai_alert | product, title, description, createdAt }`
  (`ai_alert` = généré par l'agent IA, les autres = actions utilisateur).

### Paramètres — `settings.service.ts`

| Méthode | Endpoint | Corps | Réponse |
| --- | --- | --- | --- |
| GET | `/me/profile` | — | `ProfileDto` (= `UserDto`) |
| PATCH | `/me/profile` | `PersonalInfoUpdateDto` `{ firstName, lastName, email, phone?, bio?, storeName? }` | `ProfileDto` — `422` si e-mail invalide |
| PATCH | `/me/address` | `AddressUpdateDto` `{ country?, city?, district?, address?, postalCode?, taxId? }` | `ProfileDto` |
| PUT | `/me/avatar` | `{ dataUrl }` (data-URI image, ≤ 2 Mo) — *un `multipart/form-data` est envisageable : adapter `settingsService.uploadAvatar`* | `ProfileDto` avec `avatarUrl` |
| GET | `/me/tokens` | — | `TokenBalanceDto` `{ remaining, total }` |
| GET | `/tokens/packs` | — | `TokenPackDto[]` `{ id, tokens, price }` |
| POST | `/me/tokens/purchases` | `{ packId }` | `TokenBalanceDto` mis à jour |
| POST | `/support/tickets` | `SupportMessageDto` `{ subject, message (≥ 10 car.) }` | `SupportTicketDto` `{ id, status: "open", createdAt, … }` |
| GET | `/settings/ai` | — | `AiConfigDto` `{ tone: professional \| friendly \| concise \| enthusiastic, automationThreshold (0–100), lastSyncAt }` |
| PUT | `/settings/ai` | `AiConfigUpdateDto` `{ tone, automationThreshold }` | `AiConfigDto` |
| POST | `/settings/ai/sync` | — | `AiConfigDto` avec `lastSyncAt` mis à jour |
| GET | `/me/preferences` | — | `SystemPreferencesDto` `{ theme: light \| dark \| system, language: fr \| en, timezone (IANA) }` |
| PUT | `/me/preferences` | `SystemPreferencesDto` | `SystemPreferencesDto` |

## Brancher le backend

1. Implémenter les endpoints ci-dessus.
2. Créer `.env` avec `VITE_USE_MOCK=false` et `VITE_API_URL=<url de l'API>`.
3. Redémarrer `npm run dev` (les variables `VITE_*` sont lues au démarrage). Le code des mocks n'est
   alors plus chargé, ni inclus dans le comportement de l'application.
