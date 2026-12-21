# Plan d'exécution Frontend — css-retailos-frontend (Projet-ETSIA)

## 0. Objectif & Règles anti-tokens
Construire un frontend React + TypeScript + Vite complet, dynamique et testable en local (`npm run dev`), prêt pour le branchement backend (client API typé + mocks activables via `VITE_USE_MOCK=true`).

**Règles strictes d'économie de contexte :**
1. **`figma-exports/node.json` fait 764 Ko : INTERDIT de le lire en entier.** Utiliser uniquement le fichier résumé `src/styles/figma-tokens.json` (généré par script Node one-liner avant le code).
2. **Travailler par lots stricts (1 prompt = 1 lot).** Valider `npx tsc --noEmit` et `npm run build` à la fin de chaque lot.
3. **Zéro asset inventé.** Copier et réutiliser uniquement les 22 SVG de `./figma-exports/assets/` vers `src/assets/figma/` (ne pas utiliser `hero.png`, `react.svg`, `vite.svg` du template).
4. **Réponses concises.** Ne pas réafficher de gros blocs de code déjà écrits ni résumer tout le projet à chaque étape.

---

## 1. Sources d'entrée (chemins relatifs à la racine)
- Plan : `./figma-exports/plan.md`
- JSON brut (764 Ko, à compresser uniquement) : `./figma-exports/node.json`
- Écrans (8 PNG) :
  - `./figma-exports/screens/login.png`
  - `./figma-exports/screens/signup.png`
  - `./figma-exports/screens/dashboard.png`
  - `./figma-exports/screens/products.png`
  - `./figma-exports/screens/stokcs.png` *(garder ce nom en lecture, router/nommer le code en `stocks`)*
  - `./figma-exports/screens/settings_userprofil.png`
  - `./figma-exports/screens/settings_configurations.png`
  - `./figma-exports/screens/settings_systempreferences.png`
- Assets (22 SVG dans `./figma-exports/assets/`) :
  `barre_laterale_button.svg`, `dark_icon.svg`, `dashboard.svg`, `edit_icon.svg`, `envoyer_image_icon.svg`, `eyes.svg`, `faq.svg`, `ligth_icon.svg`, `location_icon.svg`, `Logo.svg`, `notification.svg`, `products.svg`, `robot_icon.svg`, `send_request_icon.svg`, `settings.svg`, `stocks.svg`, `store_icon.svg`, `support_icon.svg`, `system_icon.svg`, `upload_file_icon.svg`, `User.svg`, `welcomeimagesignin.svg`.

---

## 2. Architecture cible (`src/`)
- **Dépendances à installer si absentes :** `react-router-dom`, `framer-motion` (ou transitions CSS GPU légères).
- **Structure :**
  - `src/assets/figma/` (copie des 22 SVG)
  - `src/styles/` (`figma-tokens.json`, `tokens.css`)
  - `src/types/` (contrats DTO backend-ready)
  - `src/services/` (`apiClient.ts`, `auth.service.ts`, `catalog.service.ts`, `settings.service.ts`)
  - `src/mocks/` (données réalistes : auth, dashboard KPI, produits, stocks, profil, configs, préférences)
  - `src/context/` (`AuthContext.tsx`, `ThemeContext.tsx`)
  - `src/components/` (`layout/`, `ui/`, `motion/`)
  - `src/pages/` (`LoginPage.tsx`, `SignupPage.tsx`, `DashboardPage.tsx`, `ProductsPage.tsx`, `StocksPage.tsx`, `settings/`)

---

## 3. Ordre d'exécution (3 lots)

### Lot 1 — Socle, tokens, assets & Auth
- Copier les 22 SVG de `./figma-exports/assets/` dans `src/assets/figma/` + créer un composant `FigmaIcon`.
- Lire `src/styles/figma-tokens.json` (si absent, l'extraire depuis `./figma-exports/node.json` via un script Node sans afficher le JSON brut) et générer `src/styles/tokens.css`.
- Mettre en place `ThemeContext` (clair/sombre/système), `AuthContext`, `apiClient.ts` (mock activable), `LoginPage` et `SignupPage` d'après `login.png` et `signup.png`, et le routage protégé (`App.tsx`).
- **Critère de sortie :** `npx tsc --noEmit` et `npm run build` OK ; `/login` et `/signup` testables.

### Lot 2 — Shell applicatif, Dashboard, Produits & Stocks
- Construire `AppShell` (Sidebar repliable, Topbar, notifications, animations de transition de pages/modales).
- Implémenter `DashboardPage`, `ProductsPage`, `StocksPage` d'après `dashboard.png`, `products.png` et `stokcs.png`, avec CRUD mocké (recherche, filtres, modales, ajustement stock, états loading/vide).
- **Critère de sortie :** parcours login → dashboard → produits → stocks fonctionnel et `npm run build` OK.

### Lot 3 — Settings (3 onglets), finitions & doc Backend
- Implémenter `UserProfileTab`, `ConfigurationsTab`, `SystemPreferencesTab` d'après les 3 PNG `settings_*.png`.
- Finaliser responsive, switcher thème (`ligth_icon.svg` / `dark_icon.svg` / `system_icon.svg`), accessibilité clavier, micro-animations.
- Ajouter dans `README.md` la liste des endpoints/DTO attendus par le backend (alignée sur `src/services/*.ts`).
- **Critère de sortie :** `npx tsc --noEmit` et `npm run build` verts, zéro erreur console.