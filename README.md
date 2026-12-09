# ERP UIB — Université Internationale Bleue

Monorepo **pnpm** de la plateforme de l'UIB : ERP académique, sites des écoles et CMS.

| Dossier | Rôle | Technologies |
|---|---|---|
| `apps/api` | API de l'ERP (port 3005, Swagger à la racine) | NestJS, Prisma 7, PostgreSQL |
| `apps/app-interne` | ERP : scolarité, DP, enseignants, étudiants, finance, présidence (port 5180) | React 19, Vite, Tailwind |
| `apps/UIB`, `apps/suptech-*` | Sites publics de l'université et des écoles | React, Vite |
| `apps/uib-payload` | CMS des sites (port 3000) | Payload, Next.js |
| `packages/database` | Seed des données de démonstration | Prisma |
| `docs/` | Documentation et référentiels officiels du Ministère | |

## Démarrage rapide (Windows)

Prérequis : Node.js 22/24, pnpm 9+, Docker Desktop démarré.

```powershell
powershell -ExecutionPolicy Bypass -File scripts\setup-local.ps1   # installe tout et prépare la base
powershell -ExecutionPolicy Bypass -File scripts\start-demo.ps1    # lance l'API et l'ERP
```

Puis <http://localhost:5180> (ou <http://127.0.0.1:5180>), compte `scolarite@uib.ma` / `password123`.

## Documentation

- [Guide d'installation et de lancement](docs/GUIDE_INSTALLATION.md)
- [Déclaration Ministère : fonctionnalité, architecture, API, règles](docs/DECLARATION_MINISTERE.md)
- [Scénario de présentation](docs/PRESENTATION.md)
- [Architecture backend](docs/BACKEND_ARCHITECTURE.md) · [Schéma de base](docs/DATABASE_SCHEMA.md) · [Dictionnaire de données](docs/DATA_DICTIONARY.md)
