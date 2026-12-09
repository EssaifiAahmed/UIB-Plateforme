# Déclaration Ministère — inscriptions et diplômés

## 1. Besoin

Chaque année, l'établissement dépose sur la plateforme du Ministère deux fichiers Excel au format imposé :

- **Liste des étudiants** inscrits (25 colonnes : Massar/CNE, CNIE ou passeport, identité, code filière accrédité,
  niveau, situation N/R/P, diplôme d'accès, série du bac, mention, lieu d'obtention, handicap, résident, bourse…) ;
- **Liste des diplômés** (13 colonnes, dont nom et prénom en arabe et l'année de diplomation).

Chaque colonne doit respecter une **nomenclature officielle** : 249 pays, 83 provinces/préfectures, 102 diplômes,
143 séries du bac, 69 filières accréditées de l'UIB. Sources : `docs/referentiels/` (fichiers fournis par l'université).

Avant ce travail, l'ERP ne stockait pas ces informations et ne savait pas produire ces fichiers : la scolarité devait
les remplir à la main. De plus, la page « Inscriptions Annuelles » existait mais n'était accessible depuis aucun menu.

## 2. Ce que fait la fonctionnalité

Menu **Déclaration Ministère** (agent de scolarité, directeur pédagogique ; super admin et président en lecture) :

| Onglet | Rôle |
|---|---|
| **Étudiants inscrits** | Contrôle ligne par ligne de l'année choisie : synthèse (conformes / à corriger), anomalies expliquées par champ, recherche et filtre. Bouton **Compléter** pour corriger un dossier. **Export Excel** au format officiel. |
| **Diplômés** | Même chose pour les diplômés de l'année. |
| **Codes filières** | Rattache chaque filière de l'ERP à ses codes accrédités (**un code par campus** : Mohammedia, Essaouira), avec suggestions automatiques. Un code se retire d'un clic. |
| **Import Excel** | Charge un fichier « Liste des étudiants » : **contrôle à blanc**, puis import (création ou mise à jour des étudiants, inscription, affectation de section). |

L'export est possible même s'il reste des anomalies : le fichier contient alors un onglet **« Anomalies (à corriger) »**.

### Saisie par l'étudiant à l'inscription en ligne

Les informations du Ministère sont saisies **par le candidat lui-même**, dans le formulaire d'inscription du site UIB
(`/inscription`), pour qu'un étudiant admis soit conforme sans intervention de la scolarité :

| Page du formulaire | Champs ajoutés |
|---|---|
| Page 1 — Informations personnelles | Nom et prénom en arabe, lieu de naissance, sexe F / M (âge de 14 à 70 ans), pays d'origine (liste officielle), situation de handicap, fonctionnaire (oui / non). La pièce d'identité suit le pays (CNIE pour le Maroc, passeport sinon). Situation familiale et parents (nom complet et CIN de chaque parent vivant, revérifiés par le serveur). CNE / Massar et nom en arabe obligatoires pour un candidat marocain ; case « Baccalauréat obtenu hors du système marocain » : Massar déclaré `be`. |
| Page 2 — Choix de formation & cursus | Série du bac (143 séries officielles, groupées marocain / étranger ; seulement les séries étrangères pour un bac étranger), année du bac, mention, lieu d'obtention (province ou « Province étrangère »). Candidat Bac+2 / Bac+3 : diplôme obtenu (liste officielle de son niveau), spécialité, année, établissement, mention et province du bac. **Vœux** : chaque vœu a son campus ; seules les écoles du campus et les filières accréditées sur ce campus sont proposées. |

Parcours des données :

1. le site contrôle la saisie et affiche les erreurs champ par champ ;
2. `POST /admissions/submit` refait les mêmes contrôles (`validerSaisieCandidat` dans `ministere.rules.ts`), refuse le
   dossier avec la liste des erreurs, sinon enregistre les **valeurs officielles normalisées** dans `DossierCandidature`
   (migration `20261207000000_add_candidature_ministere_fields`) et le nom arabe dans `Personne` ;
3. le directeur pédagogique voit ces informations dans « Admissions & Dossiers » ;
4. à l'admission, elles sont recopiées dans la fiche `Etudiant`, avec la 1re année d'inscription : l'étudiant apparaît
   conforme dans la déclaration. Le formulaire **Compléter** reste disponible pour les étudiants inscrits avant cette
   évolution ou pour corriger un dossier.

Le candidat retrouve à tout moment son **reçu de pré-inscription** depuis le suivi de candidature (« Mon reçu (PDF) »,
page `/recu-candidature`), à imprimer ou enregistrer en PDF : il est reconstruit depuis le dossier enregistré.

### Filières accréditées et campus

Les 69 filières accréditées sont réparties sur deux campus (11 à Essaouira, 58 à Mohammedia) : une même formation
ouverte sur les deux campus a **un code par campus**. La table `AccreditationFiliere` (filière, campus, code, année)
les enregistre ; `Filiere.code_ministere` garde le code le plus récent.

- **Déclaration** : chaque étudiant est déclaré avec le code de **son** campus. Une filière accréditée seulement sur
  un autre campus est signalée en anomalie.
- **Inscription en ligne** : le serveur refuse un vœu dont l'école n'est pas sur le campus, dont la filière n'appartient
  pas à l'école ou n'est pas accréditée sur ce campus. Un campus sans accréditation propre (annexe) garde ses règles
  d'ouverture. Le directeur pédagogique ne voit et ne décide un dossier que si le vœu en cours est sur son campus ;
  l'étudiant admis est rattaché au campus du vœu retenu.
- **Mise en place** : `node scripts/sync-filieres-accreditees.js` (`--dry-run` pour simuler) rattache chaque code
  accrédité à la filière existante de même école, type et intitulé, sinon crée la filière (à compléter ensuite par le
  directeur pédagogique), crée la Faculté des Métiers de la Santé si elle manque et relie écoles et départements à
  leurs campus. Il n'efface rien et peut être relancé à chaque mise à jour du référentiel ; `setup-local.ps1` le lance.
- Nouveau type de filière **Doctorat** (3 ans, niveaux D1 à D3).

## 3. Architecture

```
docs/referentiels/*.xlsx ──(scripts/build-referentiels.py)──► apps/api/src/modules/ministere/data/referentiels.json
                                                                       │
apps/api/src/modules/ministere/                                        ▼
  ministere.rules.ts       règles PURES (validation, normalisation, suggestions) — aucune dépendance Nest/Prisma
  ministere.rules.spec.ts  tests unitaires des règles
  ministere.service.ts     base de données ↔ lignes Ministère, export/import Excel (exceljs), contrôle de périmètre
  ministere.controller.ts  routes REST, rôles, périmètre école/campus
  dto/ministere.dto.ts     validation des entrées (class-validator)
apps/app-interne/src/pages/scolarite/DeclarationMinistere.tsx   interface (React + Tailwind)
```

Choix de conception :

- **Nomenclatures en JSON versionné, pas en tables** : ce sont des listes officielles en lecture seule. Le JSON est
  régénéré par `python scripts/build-referentiels.py` quand le Ministère publie une nouvelle version. Les **en-têtes
  des gabarits** y sont extraits tels quels : l'export reprend exactement les en-têtes officiels (vérifié colonne par colonne).
- **Règles isolées dans un module pur** : testables sans base, et réutilisées à l'identique par le contrôle, l'export et l'import.
- **Valeurs déduites des données existantes** quand le champ n'est pas encore saisi : situation (N/R/P) à partir de
  l'historique d'inscriptions, 1re année d'inscription, mention du diplôme d'accès à partir de la mention du bac,
  pays d'origine à partir de la nationalité, bourse à partir des bourses attribuées, « be » pour les étrangers.
- **Diplômé** = toutes les délibérations de la **dernière année** de la filière, pour l'année choisie, ont la décision `VALIDE`.

## 4. Données ajoutées (migration `20261205000000_add_ministere_declaration_fields`)

| Table | Colonnes |
|---|---|
| `Filiere` | `code_ministere` (unique), `annee_accreditation` |
| `Personne` | `nom_ar`, `prenom_ar` |
| `Etudiant` | `pays_origine`, `diplome_acces`, `specialite_diplome_acces`, `mention_diplome_acces`, `lieu_obtention_diplome`, `premiere_annee_inscription`, `handicap` (défaut `N`), `est_resident`, `est_fonctionnaire`, `est_en_mobilite`, `annexe_affectation`, `documents_fournis` |

Migrations suivantes (toutes additives) :

| Migration | Ajout |
|---|---|
| `20261207000000_add_candidature_ministere_fields` | Informations Ministère du candidat dans `DossierCandidature` |
| `20261207020000_add_personne_lieu_naissance` | `Personne.lieu_naissance` |
| `20261207030000_add_candidature_diplome_post_bac` | `DossierCandidature` : `annee_diplome_acces`, `etablissement_diplome_acces`, `bac_mention`, `bac_province` |
| `20261207040000_add_filiere_doctorat` | valeur `DOCTORAT` du type de filière |
| `20261207050000_add_accreditation_filiere` | table `AccreditationFiliere` |
| `20261207060000_add_voeu_campus` | `VoeuCandidature.campus_id` (repris du dossier pour les vœux existants) ; unicité (dossier, campus, filière) |
| `20261208000000_add_personne_famille` | `Personne` : `situation_familiale`, `pere_vivant`, `nom_pere`, `cin_pere`, `mere_vivante`, `nom_mere`, `cin_mere` |

Uniquement des ajouts de colonnes, toutes optionnelles ou avec une valeur par défaut, donc **sans impact sur les
autres modules**. Comme pour les migrations précédentes du projet, les mêmes `ADD COLUMN IF NOT EXISTS` sont appliqués
au démarrage de l'API (`PrismaService.ensureMinistereColumns`) : la base partagée se met à jour toute seule.

## 5. API (`/api/ministere`, documentée dans Swagger)

| Méthode | Route | Rôles |
|---|---|---|
| GET | `/referentiels` | public (données officielles, sans donnée personnelle) |
| GET | `/filieres` · PATCH `/filieres/:id` · DELETE `/filieres/:id/codes/:code` | lecture : scolarité, DP, super admin, président · écriture : scolarité, DP, super admin |
| GET | `/etudiants` · `/diplomes` | scolarité, DP, super admin, président |
| GET | `/etudiants/export` · `/diplomes/export` | idem — fichier `.xlsx` |
| GET · PATCH | `/etudiants/:id/dossier` | lecture : idem · écriture : scolarité, super admin |
| POST | `/etudiants/import?dryRun=true\|false` | scolarité, super admin — fichier `.xlsx` ≤ 5 Mo, ≤ 2000 lignes |

**Sécurité** : JWT obligatoire (sauf référentiels). Le **périmètre école/campus est imposé par le jeton** pour tous
les rôles sauf super admin et président : un agent ne voit, ne modifie et n'importe que les étudiants et filières de
son école. Un import ne peut pas modifier un étudiant d'une autre école, même si sa CIN, son Massar ou son passeport
figure dans le fichier.

## 6. Règles de contrôle (extrait de la nomenclature officielle)

- Massar/CNE obligatoire : lettre + 9 chiffres, 10 chiffres, ou `be` hors système marocain.
- CNIE obligatoire si le pays d'origine est le Maroc, passeport obligatoire sinon.
- Date de naissance réelle au format JJ/MM/AAAA, âge entre 14 et 70 ans.
- Code filière présent dans les filières accréditées ; niveau entre 1 et 7 et au plus égal à la durée de la filière.
- Diplôme d'accès, série du bac et lieu d'obtention présents dans la nomenclature ; spécialité obligatoire pour un diplôme post-bac.
- Années au format AAAA/AAAA+1 ; bac obtenu avant la 1re inscription ; diplomation après la 1re inscription.
- Valeurs codées : situation N/R/P, mention p/ab/b/tb/e/ns, handicap N/A/M/V/AM/AV/MV/T/XX, résident, fonctionnaire et mobilité O/N, bourse de 0 à 100 %.
- Nom et prénom en arabe écrits en caractères arabes (liste des diplômés).

La saisie est tolérante : accents et majuscules sont corrigés automatiquement vers le libellé officiel
(« algerie » devient « Algérie », « Femme » devient « F », « Très bien » devient « tb »).

## 7. Vérifications effectuées

- **19 tests unitaires** des règles (dont la saisie du candidat à l'inscription en ligne) : `cd apps/api && npx jest src/modules/ministere`.
- Build de production API (`nest build`) et front (`tsc -b && vite build`), lint du front sans erreur sur les fichiers ajoutés.
- Tests HTTP de bout en bout : 401 sans jeton, 400 pour une valeur hors nomenclature, 409 pour un code filière en
  double, 403 hors périmètre, import idempotent (le rejouer met à jour sans dupliquer), en-têtes exportés identiques au gabarit officiel.
- Parcours navigateur automatisé (Playwright) sur une base neuve : correction d'une anomalie, export des diplômés,
  import du fichier exemple, aucune erreur dans la console.
- Inscription en ligne de bout en bout (navigateur) : création du compte candidat, refus d'un nom arabe manquant et d'un
  lieu hors nomenclature, envoi du dossier, admission par le directeur pédagogique, puis l'étudiant apparaît conforme
  dans la déclaration (0 anomalie). Même parcours par l'API pour un candidat étranger (passeport, Massar « be »).
- Vœux par campus (navigateur) : à Essaouira, seules les 4 licences Santé accréditées sur ce campus sont proposées ; la
  même filière peut être demandée à Essaouira et à Mohammedia. Le serveur refuse une filière non accréditée sur le
  campus, une filière d'une autre école et un vœu en double. Le directeur pédagogique de Mohammedia ne voit pas un
  dossier dont le vœu en cours est à Essaouira. Le reçu, ouvert depuis le suivi, s'imprime sur une page.

## 8. Limites connues et suites possibles

- Les 2 suites Jest `app.controller.spec.ts` et `etudiants.service.spec.ts` échouaient **déjà avant ce travail** :
  `@nestjs/testing` 12 est livré en ESM et la config Jest ne le transforme pas. À corriger au niveau du projet
  (`transformIgnorePatterns` ou passage à Vitest).
- Des fichiers `pnpm-workspace.yaml` parasites (générés par pnpm et jamais complétés) se trouvent dans `apps/api`,
  `apps/UIB`, `apps/suptech-*` : lancer `pnpm` depuis ces dossiers échoue. Les scripts passent par
  `pnpm --filter` depuis la racine.
- Un étudiant admis se connecte avec l'email de sa candidature : aucune adresse académique n'est créée à l'admission.
- La colonne « Annexes » du gabarit renvoie à une nomenclature d'annexes non fournie : le champ est en texte libre.
- Les étudiants créés par import reçoivent un compte au mot de passe aléatoire, connu de personne : ils choisissent le
  leur avec « Mot de passe oublié » (vérifié : le code OTP est bien généré). L'envoi de l'email suppose un SMTP configuré.
