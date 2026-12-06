# Aurion SSO (Next.js)

Portage de l'app Express + Svelte (login / consent / logout Ory Hydra, OPAQUE, LDAP) vers Next.js (App Router).
Mêmes URLs publiques que l'ancienne app, donc la config Hydra ne change pas.

## Start

```bash
npm install
cp .env.example .env
npm run opaque:setup
npm run dev
```
## Production

```bash
npm run build && npm start        # ou : docker build -t aurion-sso .
```
