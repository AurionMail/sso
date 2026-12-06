# Aurion SSO (Next.js)

Portage de l'app Express + Svelte (login / consent / logout Ory Hydra, OPAQUE, LDAP) vers Next.js (App Router).
Mêmes URLs publiques que l'ancienne app, donc la config Hydra ne change pas.

## Démarrage

```bash
npm install
cp .env.example .env.local        # puis remplir
npm run opaque:setup              # génère OPAQUE_SERVER_SETUP (à mettre dans .env.local)
npm run dev                       # http://localhost:3030
```

- Copie ton dossier `public/` (au minimum `icon.png`) dans `./public`.
- Copie ta traduction française d'origine sur `messages/fr.json` : les clés manquantes retombent sur l'anglais.
  `messages/fr.json` fourni est un brouillon. Clés **ajoutées** par rapport à `translation.json` :
  `login.ssoError`, `init.errors.required`, `init.errors.generic`, `consent.*`, `device.*`, `errors.*`.

## Production

```bash
npm run build && npm start        # ou : docker build -t aurion-sso .
```

Les variables d'environnement sont lues **à l'exécution** (pages dynamiques) : pas de `NEXT_PUBLIC_*`, une même image sert pour tous les environnements.

## Correspondance des routes

| Avant (Express) | Maintenant |
|---|---|
| `GET /` | `app/page.tsx` |
| `GET /login` (+ JSON) | `app/login/page.tsx` + `LoginForm.tsx` |
| `POST /login/opaque/init` | `POST /api/login/opaque/init` |
| `POST /login` | `POST /api/login` (+ `POST /api/login/deny`) |
| `/login/oidc/redirect`, `/callback` | `app/login/oidc/{redirect,callback}/route.ts` |
| `/login/oidc/sso` | `app/login/oidc/sso/` |
| `GET/POST /consent` | `app/consent/` + `POST /api/consent` |
| `GET/POST /logout` | `app/logout/` + `POST /api/logout` |
| `GET/POST /logout/all` | `app/logout/all/` + `POST /api/logout/all` |
| `/init`, `/init/start` | `app/init/` + `POST /api/init`, `POST /api/init/start` |
| `/api/changePassword/{init,auth,change}` | identique (CORS + `OPTIONS` gérés) |
| `/exited`, `/changedPassword`, `/close-window` | pages du même nom |
| `/device/verify`, `/device/success` | `app/device/...` + `POST /api/device/verify` |
| `/conf` | **supprimé** (voir `npm run opaque:setup`) |
| `/stub/oidc-cert` | **supprimé** (stub de conformité OIDC, inactif hors `CONFORMITY_FAKE_CLAIMS=1`) |

## Ce qui change volontairement

- **`OPAQUE_SERVER_SETUP` est obligatoire** : la valeur par défaut codée en dur dans `opaque.ts` a disparu.
  ⚠ Si cette valeur a servi en production, la clé est à considérer comme exposée. La changer invalide tous les mots de passe enregistrés (réinitialisation via `/init`).
- **Plus de CSRF `csurf`** (abandonné). Les POST exigent `Content-Type: application/json` (un POST cross-site déclenche un preflight CORS) ; le `*_challenge` Hydra sert déjà de jeton non devinable.
- **SSO OIDC externe** : `redirect_to` et le token Core ne transitent plus dans l'URL (redirection ouverte + token dans l'historique). Ils sont gardés côté serveur, à usage unique, et la page SSO reçoit `?id=...`. Le domaine webmail vient de l'env, plus du query string. Le `state` OIDC est à usage unique.
- **LDAP** : valeur échappée dans le DN, mot de passe vide refusé (un bind vide = bind anonyme réussi).
- **`/api/changePassword/change`** renvoie une erreur si l'enregistrement du nouveau mot de passe échoue (avant : `success: true` quoi qu'il arrive).
- Petits bugs corrigés : libellé « confirmer le mot de passe » (utilisait `newPassword`), clé i18n `init.errors.requiredFields` inexistante, texte français en dur sur la déconnexion annulée.
- Déconnexion des bridges : compte par origine (plus de double comptage).

## Limites connues

- Sessions OPAQUE, états OIDC et handoff SSO sont **en mémoire** (`lib/server/ttl-store.ts`) : une seule instance. Pour plusieurs instances, remplace par Redis (3 fonctions : `put`/`take`).
- `consent`, `device` : les vues EJS d'origine n'étaient pas fournies, ces pages sont des recréations simples (même style).

## À tester une fois installé

1. `npm run typecheck` puis `npm run build`
2. Client OAuth2 de test dans Hydra : login → consent → token → logout
3. Bridges (webmail / CryptPad) : envoi du secret au login, `LOGOUT` au logout
4. `/logout/all` depuis le webmail, `/init?username=...&tempPassword=...`
5. `changePassword` depuis le webmail (CORS + preflight)
6. SSO OIDC externe (si utilisé)
