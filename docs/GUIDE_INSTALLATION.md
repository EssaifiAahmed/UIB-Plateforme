# Guide d'installation et de lancement — ERP UIB (branche `salmati`)

Ce guide permet de faire tourner le projet **sur un PC Windows 10/11** (≈ 30 min la première fois), puis de le présenter.

## 1. Prérequis (à installer une seule fois)

| Outil | Version | Installation | Vérification (PowerShell) |
|---|---|---|---|
| **Git** | récente | <https://git-scm.com/download/win> (options par défaut) | `git --version` |
| **Node.js** | **22 ou 24** (LTS) | <https://nodejs.org> → installeur « LTS », options par défaut | `node -v` |
| **pnpm** | 9 ou plus | dans PowerShell : `corepack enable` puis `corepack prepare pnpm@9.15.5 --activate` | `pnpm -v` |
| **Docker Desktop** | récente | <https://www.docker.com/products/docker-desktop/> → redémarrer le PC si demandé, puis **lancer Docker Desktop** et attendre « Engine running » | `docker info` |

> Docker sert uniquement à faire tourner la base **PostgreSQL** sans l'installer : rien d'autre à configurer.
> Si `corepack` refuse (droits), ouvrir PowerShell **en administrateur** pour cette commande uniquement.

## 2. Récupérer le projet sur la branche `salmati`

```powershell
cd $HOME\Documents
git clone https://github.com/EssaifiAahmed/UIB-Plateforme.git
cd UIB-Plateforme
git checkout salmati
```

Configurer **son identité Git uniquement pour ce projet** (ne touche pas la configuration globale du PC) :

```powershell
git config --local user.name  "Salma Razzoug"
git config --local user.email "ADRESSE_EMAIL_DU_COMPTE_GITHUB"
git config --local --list   # vérifier
```

> L'email doit être celui du compte GitHub de Salma (ou son adresse `...@users.noreply.github.com`,
> visible dans GitHub → Settings → Emails) pour que les commits apparaissent sous son profil.

## 3. Installer et préparer la base (une seule commande)

Docker Desktop doit être **démarré**. Puis, à la racine du projet :

```powershell
powershell -ExecutionPolicy Bypass -File scripts\setup-local.ps1
```

Le script fait tout, dans l'ordre : vérification des prérequis → base PostgreSQL (Docker) → fichiers `.env`
→ `pnpm install` → clients Prisma → schéma de la base → données de démonstration → les 69 filières accréditées
(`scripts/sync-filieres-accreditees.js`).
Il est **relançable sans risque**. Pour repartir d'une base vierge (avant une présentation par exemple) :

```powershell
powershell -ExecutionPolicy Bypass -File scripts\setup-local.ps1 -Reset
```

## 4. Lancer l'application

```powershell
powershell -ExecutionPolicy Bypass -File scripts\start-demo.ps1
```

Deux fenêtres s'ouvrent (API et application) puis le navigateur. Pour tout arrêter : fermer ces deux fenêtres.

| Adresse | Contenu |
|---|---|
| <http://localhost:5180> (ou <http://127.0.0.1:5180>) | Application interne (ERP) |
| <http://localhost:3005> | Documentation interactive de l'API (Swagger) |

Comptes de démonstration (mot de passe **`password123`**) :

| Compte | Rôle | Ce qu'il voit |
|---|---|---|
| `scolarite@uib.ma` | Agent de scolarité — Suptech Santé | Menu **Déclaration Ministère** (compte principal de la démo) |
| `scolarite.info@uib.ma` / `scolarite.envi@uib.ma` / `scolarite.fms@uib.ma` | Scolarité Informatique / Environnement / Faculté des Métiers de la Santé | Dossiers (ZIP) et Excel des demandes de bourse de **leur** école uniquement |
| `dp.sante@uib.ma` / `dp.envi@uib.ma` / `dp.info@uib.ma` / `dp.fms@uib.ma` | Directeurs pédagogiques Santé / Environnement / Informatique / Faculté des Métiers de la Santé | Menu « Admissions & Dossiers » : dossiers (ZIP) et Excel des demandes de bourse de **leur** école |
| `superadmin@uib.ma` | Super administrateur | Toutes les écoles |

**Candidatures de test** : une fois l'application lancée, dans un autre PowerShell à la racine du projet :

```powershell
node scripts/demo-candidatures.js
```

Crée 3 candidatures déposées par école (sans bourse, demande de bourse complète, étudiant étranger avec une bourse déjà attribuée), avec leurs fichiers. On peut alors tester avec chaque compte la liste des dossiers, le ZIP et l'Excel des demandes de bourse. Relancer ne crée pas de doublon.

> Pour lancer **tous** les sites de la plateforme (portail UIB, sites Suptech, Payload) : `scripts\launch.ps1`.

## 5. Dépannage

| Symptôme | Solution |
|---|---|
| `Docker Desktop n'est pas démarré` | Lancer Docker Desktop, attendre « Engine running », relancer. |
| `... cannot be loaded because running scripts is disabled` | Toujours lancer avec `powershell -ExecutionPolicy Bypass -File ...` comme ci-dessus. |
| `port 5432 is already allocated` | Un PostgreSQL est déjà installé sur le PC : l'arrêter (services Windows) ou changer le port dans `docker-compose.yml` **et** dans `apps\api\.env.development`. |
| Page blanche / « Failed to fetch » | L'API n'est pas prête : regarder la fenêtre « UIB API :3005 », attendre `Application is running`. |
| Erreur `packages field missing or empty` | Ne pas lancer `pnpm` depuis `apps\api` : utiliser les scripts, ou `pnpm --filter @erp-uib/api dev` depuis la racine. |

## 6. Travailler au quotidien

**Après chaque `git pull`** (nouvelles colonnes, dépendances ou filières possibles), fermer les fenêtres de l'API et du
site, puis :

```powershell
powershell -ExecutionPolicy Bypass -File scripts\setup-local.ps1     # sans -Reset : les données sont conservées
powershell -ExecutionPolicy Bypass -File scripts\start-demo.ps1
```

```powershell
git pull                       # récupérer le travail poussé
# ... modifications ...
git add <fichiers>
git commit -m "feat(ministere): description courte"
git push
```

Convention de commit utilisée sur la branche : `type(portée): message` — `feat` (fonctionnalité), `fix` (correction),
`docs`, `refactor`, `style`, `chore` (outillage), un commit par sujet.

---

Pour la présentation elle-même : voir [PRESENTATION.md](PRESENTATION.md).
Pour le détail technique de la fonctionnalité : voir [DECLARATION_MINISTERE.md](DECLARATION_MINISTERE.md).
