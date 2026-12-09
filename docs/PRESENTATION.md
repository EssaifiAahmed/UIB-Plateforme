# Présenter l'inscription en ligne des étudiants et la « Déclaration Ministère » (≈ 13 minutes)

Ce document donne, pour chaque étape : **où cliquer**, **quoi faire**, et **le texte à dire** (en citation).
Les libellés entre « » sont ceux affichés à l'écran.

---

## 0. Ce que j'ai réalisé (à connaître avant de présenter)

**Ma partie : l'inscription.** L'ERP existait déjà (connexion, rôles, menus, tables Étudiant, Filière, Inscription,
formulaire de candidature en 3 pages, délibérations, bourses). J'y ai ajouté :

1. **l'inscription en ligne complète** : le nouvel étudiant saisit lui-même, sur le site, toutes les informations
   exigées par le Ministère ; elles sont contrôlées puis enregistrées dans la base ;
2. **la déclaration des inscrits et des diplômés au Ministère**, qui se remplit toute seule à partir de ces informations
   et signale les erreurs éventuelles ;
3. la correction de la page des inscriptions.

**Le parcours complet :** l'étudiant remplit le formulaire sur le site → dossier en base → le directeur pédagogique
l'admet → la fiche étudiant est créée avec ces informations → il apparaît **conforme** dans la déclaration Ministère,
sans aucune saisie de la scolarité.

| Couche | Ce que j'ai fait |
|---|---|
| **Formulaire d'inscription en ligne (site UIB)** | Ajout des champs Ministère : nom et prénom **en arabe**, pays d'origine, situation de handicap, fonctionnaire ou non (page 1) ; **série du bac** (143 séries officielles), année du bac, diplôme d'accès, mention, **lieu d'obtention** (page 2). Listes de recherche officielles, contrôles et messages d'erreur clairs ; CNE / Massar obligatoire seulement pour les marocains. Lieu de naissance, sexe F / M, âge de 14 à 70 ans, bac étranger (Massar « be »), diplôme Bac+2 / Bac+3 détaillé. Chaque **vœu a son campus** et ne propose que les filières accréditées sur ce campus. Le récapitulatif et le reçu affichent ces informations ; le reçu se réimprime depuis le suivi de candidature. |
| **Admission (API)** | Le dossier envoyé est **revérifié par le serveur** avec les règles du Ministère (refus avec la liste des erreurs) et les valeurs sont enregistrées au format officiel (ex. « très bien » → `tb`). À l'admission, elles sont **recopiées dans la fiche étudiant**, avec la 1re année d'inscription. 7 colonnes ajoutées à `DossierCandidature` (migration `20261207000000_add_candidature_ministere_fields`). |
| **Espace directeur pédagogique** | Dans « Admissions & Dossiers », le dossier affiche les informations Ministère saisies par le candidat. |
| **Base de données** | 12 colonnes ajoutées à `Etudiant` (pays d'origine, diplôme d'accès, spécialité, mention, lieu d'obtention, 1re année d'inscription, handicap, résident, fonctionnaire, mobilité, annexe, documents fournis), nom et prénom **en arabe** dans `Personne`, **code Ministère** et année d'accréditation dans `Filiere`. Migration `20261205000000_add_ministere_declaration_fields` : uniquement des ajouts. |
| **Référentiels officiels** | Les Excel du Ministère (`docs/referentiels/`) convertis par `scripts/build-referentiels.py` : 249 pays, 83 provinces, 102 diplômes, 143 séries du bac, 69 filières accréditées, et les en-têtes exacts des 2 gabarits. |
| **Backend (NestJS)** | Nouveau module `apps/api/src/modules/ministere/` : règles de conformité, contrôle, **export Excel**, **import Excel**, suggestion des codes filières, sécurité par école, **19 tests automatiques**, codes filière **par campus** et script de synchronisation des 69 filières accréditées. |
| **Interface (React)** | Nouvelle page **Déclaration Ministère** avec 4 onglets et le **formulaire « Compléter le dossier »**. Entrées de menu pour la scolarité et le directeur pédagogique. |
| **Correction** | Page **Inscriptions Annuelles** : elle existait mais n'était dans aucun menu, restait bloquée en chargement et son total était faux. |
| **Installation** | Base PostgreSQL dans Docker, installation et lancement en une commande, données de démonstration, documentation. |

### Le formulaire « Compléter le dossier » (créé par moi)

Il s'ouvre avec le bouton **« Compléter »** sur chaque étudiant. Il permet à la scolarité de compléter la fiche
d'inscription exigée par le Ministère :

- identité : N° Massar / CNE, N° CNIE (marocains) ou N° passeport (étrangers), **nom et prénom en arabe** (saisis de droite à gauche), sexe, date de naissance ;
- parcours : pays d'origine, diplôme d'accès, spécialité (si post-bac), mention, lieu d'obtention (province),
  **série du baccalauréat** (regroupée en « Bac marocain » / « Bac étranger »), année du bac, 1re année d'inscription ;
- situation : handicap, résident (cité universitaire), fonctionnaire, en mobilité, annexe, documents fournis.

Les champs à nomenclature sont des **listes de recherche** : on tape quelques lettres, on choisit la valeur officielle.
Une valeur qui n'existe pas est **refusée par le serveur** avec un message clair (la validation ne dépend pas que de l'écran).

> Le **formulaire de candidature en ligne** existait déjà (identité, choix de formation, notes, pièces jointes) mais ne
> demandait aucune information du Ministère : un étudiant admis restait non conforme. Je l'ai complété, du formulaire
> jusqu'à la base de données. Ce formulaire « Compléter le dossier » sert désormais surtout aux étudiants déjà inscrits
> avant cette évolution, ou à corriger un dossier.

---

## 1. Préparation (5 minutes avant)

1. Ouvrir **Docker Desktop**, attendre « Engine running ».
2. Dans un terminal, à la racine du projet :
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts\setup-local.ps1 -Reset   # données de démo propres
   powershell -ExecutionPolicy Bypass -File scripts\start-demo.ps1
   ```
3. Le script ouvre 3 fenêtres (API, application interne, site). Dans le navigateur, ouvrir 2 onglets :
   - onglet 1 : le site <http://localhost:5173/login-register> (toujours **localhost**, pas 127.0.0.1 : sinon « Network Error ») ;
   - onglet 2 : l'ERP <http://localhost:5180>, se connecter avec **`dp.sante@uib.ma`** / **`password123`** (directeur pédagogique).
4. Préparer un PDF et une photo (n'importe lesquels) à joindre au formulaire.
5. Garder ouverts : le dossier `docs\referentiels` (explorateur Windows) et le fichier `docs\demo\liste_des_etudiants_exemple.xlsx` à portée.
6. Navigateur en plein écran (**F11**), zoom à 100 %.

> Après la démo, un candidat a été admis, l'anomalie est corrigée et 2 étudiants sont importés : pour refaire la démo,
> relancer les 2 commandes ci-dessus.

---

## 2. Déroulé

### Étape 1 — Le problème (1 min)

**Action :** dans l'explorateur, ouvrir `docs\referentiels\liste_des_etudiants.xls` (le gabarit officiel).

> « Chaque année, l'université doit déposer au Ministère la liste de ses étudiants inscrits et la liste de ses
> diplômés, dans un fichier Excel au format imposé. Celui-ci a 25 colonnes, et chaque colonne suit une nomenclature
> officielle : 249 pays, 83 provinces, 143 séries du bac, 69 filières accréditées. Jusqu'ici, l'ERP ne gérait pas ces
> informations : la scolarité remplissait ce fichier à la main, et un fichier avec des erreurs est refusé.
> Ma solution : c'est l'étudiant lui-même qui saisit ces informations au moment de son inscription en ligne, elles sont
> contrôlées tout de suite, et la déclaration se remplit toute seule. »

### Étape 2 — Un nouvel étudiant s'inscrit sur le site (3 min) — onglet 1, le site

**Où cliquer :** sur <http://localhost:5173/login-register>, créer un compte : nom `BENNANI`, prénom `Salma`, un email
**jamais utilisé** (ex. `salma.demo1@example.com`), un téléphone, un mot de passe (ex. `Password123!`).

**Action :** le code de vérification s'affiche dans le message en haut (« Code de test : … », car l'envoi d'email n'est
pas configuré en local) → le saisir. Le formulaire d'inscription s'ouvre (« Page 1 : Informations Personnelles »).

> « Je suis un nouveau bachelier : je crée mon compte, je confirme mon email avec un code, et j'arrive sur le formulaire
> d'inscription. »

**Page 1 — Action :** remplir CNE `R140000777`, date de naissance, sexe, téléphone, N° CIN (ex. `BK123456`), adresse,
joindre la CIN (PDF) et la photo. **Laisser le nom en arabe vide**, cliquer **« Suivant »**.

**Montrer :** le message rouge « Le nom en arabe est requis pour les candidats marocains ».

> « Ici j'ai ajouté le bloc “Informations demandées par le Ministère”. Pour un candidat marocain, le nom en arabe et le
> code Massar sont obligatoires : le formulaire le dit tout de suite, avec un message clair. »

**Action :** nom en arabe `بناني`, prénom en arabe `سلمى` (le champ s'écrit de droite à gauche), « Pays d'origine » : taper
`mar` → **« Maroc »**, « Situation de handicap » : « Aucun handicap », « Êtes-vous fonctionnaire ? » : « Non ». **« Suivant »**.

> « Le pays se choisit dans la liste officielle des 249 pays. Pour un candidat étranger, le CNE n'est pas demandé : le
> Ministère utilise alors le code “be”. »

**Page 2 — Action :** dans le cadre **« Baccalauréat et diplôme d'accès »** :
« Série du baccalauréat » → **« Bac Sciences Physiques »** (groupe « Baccalauréat marocain »), année `2025`,
mention **« Bien »**, « Lieu d'obtention du bac » : taper `Nulle part`. Remplir les notes (ex. 14,5 et 15,25), joindre le
diplôme et le relevé du bac, choisir la formation (Campus 1 → école → Licence → **Licence Infirmier Polyvalent**),
**« Suivant »**.

**Montrer :** « Choisissez un lieu dans la liste proposée ».

> « Chaque champ suit la nomenclature du Ministère : les 143 séries du bac sont regroupées en bac marocain et bac
> étranger, et un lieu qui n'existe pas est refusé. »

**Action :** « Lieu d'obtention » : taper `rab` → **« Préfecture: Rabat »**. **« Suivant »**, puis sur la page 3 (bourse)
**« Suivant »** : l'écran **« Candidature Soumise ! »** s'affiche avec le reçu (nom en arabe, pays, bac, lieu).

> « Le dossier est envoyé. Le serveur refait tous ces contrôles, donc on ne peut pas les contourner, et enregistre les
> valeurs au format officiel dans la base de données. »

### Étape 3 — Le directeur pédagogique admet l'étudiant (1 min) — onglet 2, l'ERP

**Où cliquer :** menu de gauche → **« Admissions & Dossiers »** → cliquer sur le dossier de **BENNANI Salma**.

**Montrer :** dans « Informations personnelles » : « Nom en arabe », « Pays d'origine », « Handicap », « Fonctionnaire » ; dans « Profil
académique saisi » : « Série du bac », « Année du bac », « Mention », « Lieu d'obtention ».

> « Le directeur pédagogique voit tout ce que l'étudiant a saisi. »

**Action :** cliquer **« Admettre »**, puis **« Confirmer admission »**.

> « À l'admission, la fiche étudiant est créée automatiquement, avec son code Apogée et ses informations Ministère. »

**Action :** se déconnecter, puis se reconnecter avec **`scolarite@uib.ma`** / **`password123`**.

### Étape 4 — La page (30 s)

**Où cliquer :** menu de gauche → **« Declaration Ministere »**.

**Montrer :** le titre « Déclaration Ministère », le sélecteur « Année universitaire » en haut à droite, les 4 onglets.

> « J'ai créé ce module dans l'espace scolarité. On choisit l'année universitaire, et on a quatre onglets : le contrôle
> des inscrits, les diplômés, le rattachement des filières, et l'import. »

### Étape 5 — Le contrôle de conformité (1 min 30) — onglet « Étudiants inscrits »

**Montrer :** les 3 cartes « Inscrits à déclarer », « Lignes conformes » (avec le %), « À corriger » (en rouge : 1).

> « Dès l'ouverture, chaque dossier est contrôlé avec les règles du Ministère. Ici, une ligne est à corriger. »

**Montrer :** la ligne de **BENNANI Salma**, l'étudiante admise à l'étape 3 : conforme, situation « Nouveau ».

> « L'étudiante qui vient de s'inscrire sur le site est déjà là, conforme : personne à la scolarité n'a rien saisi. »

**Action :** cocher **« Seulement les lignes à corriger »** → la ligne de **Nadia Berrada** reste seule, avec
l'anomalie « Lieu d'obtention du diplôme d'accès obligatoire ».

> « Le système dit exactement ce qui manque, champ par champ. »

**Action :** décocher, puis montrer la ligne d'**Amine** (colonne Filière : « Code : 346322H », situation « L3 · Promu »).

> « Et l'ERP déduit déjà tout ce qu'il peut : la situation Nouveau, Redoublant ou Promu à partir de l'historique
> d'inscription, la mention à partir de celle du bac, le taux de bourse à partir des bourses attribuées, et le code
> “be” pour un étudiant étranger sans Massar. »

### Étape 6 — Le formulaire : corriger en direct (1 min 30)

**Où cliquer :** sur la ligne de Nadia, bouton **« Compléter »** → le formulaire s'ouvre.

**Action :** dans **« Lieu d'obtention (province) »**, taper `rab` puis choisir **« Préfecture: Rabat »** dans la liste.

> « Voici le formulaire de complétion du dossier. Les champs officiels sont des listes de recherche : je tape trois
> lettres et je choisis la valeur exacte de la nomenclature, donc pas de faute de frappe possible. »

**Montrer au passage :** « Nom en arabe » (s'écrit de droite à gauche), « Série du baccalauréat » (groupes « Bac marocain »
et « Bac étranger »), « Pays d'origine ».

> « Le nom en arabe, exigé pour les diplômés, s'écrit de droite à gauche, et les 143 séries du bac sont regroupées. »

**Action :** cliquer **« Enregistrer »** → la carte « À corriger » passe à **0**, « Lignes conformes » à **100 %**.

> « J'enregistre : le dossier est conforme, toute la liste est prête. »

*(Optionnel, 20 s)* rouvrir **« Compléter »**, taper `Nulle part` dans « Lieu d'obtention (province) », **« Enregistrer »** :
le serveur refuse avec un message. Cliquer **« Annuler »**.

> « Si on saisit une valeur hors nomenclature, le serveur la refuse : la règle est appliquée côté serveur, pas seulement à l'écran. »

### Étape 7 — L'export officiel (1 min)

**Où cliquer :** bouton **« Exporter la liste des étudiants (.xlsx) »** → ouvrir le fichier téléchargé.

> « L'export produit le fichier au format exact du Ministère : mêmes en-têtes, même ordre, prêt à déposer. S'il restait
> des anomalies, le fichier contiendrait un onglet “Anomalies” pour les retrouver. »

### Étape 8 — Les diplômés (45 s) — onglet « Diplômés »

**Montrer :** **Amine Rochdi** apparaît. **Action :** **« Exporter la liste des diplômés (.xlsx) »**.

> « Un étudiant est diplômé quand toutes les délibérations de la dernière année de sa filière sont validées. Amine a
> validé ses semestres 5 et 6 de licence : il apparaît automatiquement, avec son nom en arabe et son année de
> diplomation. Rien à saisir. »

### Étape 9 — Les codes filières (45 s) — onglet « Codes filières »

**Montrer :** la phrase « 2/2 filières rattachées » (les filières de l'école de l'agent), chaque filière avec son code
(Licence Maintenance Médicale → 346322H, Licence Infirmier Polyvalent → 307932T),
la liste **« Suggestions »** et les boutons **« Rattacher »** / **« Détacher »**.

> « Le Ministère identifie chaque filière par son code d'accréditation. Chaque filière de l'ERP y est rattachée ici.
> Le système propose lui-même le bon code, en comparant l'intitulé, le type de diplôme, l'école et la ville du campus. »

### Étape 10 — L'import Excel (1 min 30) — onglet « Import Excel »

**Action :** dans **« Fichier .xlsx »**, choisir `docs\demo\liste_des_etudiants_exemple.xlsx`, puis **« Contrôler »**.

**Montrer :** 2 lignes valides, 1 ligne en erreur avec 10 anomalies expliquées (Massar invalide, date du 31 février,
pays « Atlantide », niveau 8…).

> « La scolarité peut aussi charger un fichier au format du Ministère. D'abord un contrôle à blanc : rien n'est écrit.
> Deux lignes sont valides, la troisième est refusée et chaque erreur est expliquée. »

**Action :** **« Importer les lignes valides »** → confirmer avec **OK**.

> « J'importe : les deux étudiants sont créés, dont un étudiant sénégalais avec passeport et le code “be”. Ils sont
> inscrits pour l'année, affectés à une section, et ont un compte : ils choisissent leur mot de passe avec “Mot de passe
> oublié”. Si on réimporte le même fichier, ils sont mis à jour, sans doublon. »

**Action :** revenir sur **« Étudiants inscrits »** : Salma El Amrani et Moussa Diop y sont, conformes.

### Étape 11 — La page Inscriptions Annuelles (20 s)

**Où cliquer :** menu de gauche → **« Inscriptions Annuelles »**.

> « Cette page existait mais n'était accessible depuis aucun menu, restait bloquée en chargement et affichait un total
> faux. Je l'ai corrigée et ajoutée au menu. »

### Étape 12 — Qualité, sécurité, technique (1 min)

> « Côté technique : la base est en PostgreSQL avec Prisma, l'API en NestJS, le site et l'ERP en React. J'ai ajouté les champs
> du Ministère par une migration qui ne fait que des ajouts, donc sans impact sur les autres modules. Les règles du
> Ministère sont isolées dans un fichier dédié et vérifiées par 15 tests automatiques, et les mêmes règles servent au
> formulaire d'inscription en ligne, au contrôle, à l'export et à l'import. Pour la sécurité, chaque agent ne voit et ne modifie que son école : un agent
> d'une autre école reçoit un refus. Enfin, tout s'installe en une commande grâce à Docker. »

*(Optionnel)* ouvrir <http://localhost:3005> : la documentation de l'API (Swagger), section « ministere ».

**Conclusion :**

> « En résumé : l'étudiant saisit lui-même ses informations à l'inscription, elles sont contrôlées tout de suite, et ce
> qui se faisait à la main, avec un risque de refus, se fait maintenant en quelques clics, avec un fichier conforme au
> format officiel. »

---

## 3. Si on demande le code

| Question | Fichier à ouvrir |
|---|---|
| Le formulaire d'inscription en ligne ? | `apps/UIB/src/features/admission/components/Step3PersonalInfo.tsx` (page 1) et `Step5ProgramChoices.tsx` (page 2) ; listes officielles : `apps/UIB/src/features/admission/utils/referentielsMinistere.ts` |
| Où arrive le dossier envoyé ? | `apps/api/src/modules/admission/admission.service.ts` (`submitDossier` : contrôle et enregistrement ; `ensureStudentForAdmittedDossier` : création de la fiche étudiant à l'admission) |
| Où sont les règles du Ministère ? | `apps/api/src/modules/ministere/ministere.rules.ts` (+ tests : `ministere.rules.spec.ts`) |
| Qu'as-tu ajouté en base ? | `apps/api/prisma/schema.prisma` (modèles `Etudiant`, `Personne`, `Filiere`, `DossierCandidature`) et les migrations `20261205000000_add_ministere_declaration_fields` et `20261207000000_add_candidature_ministere_fields` |
| Comment marche l'export / l'import ? | `apps/api/src/modules/ministere/ministere.service.ts` |
| Les routes de l'API ? | `apps/api/src/modules/ministere/ministere.controller.ts` (ou Swagger) |
| L'interface et le formulaire ? | `apps/app-interne/src/pages/scolarite/DeclarationMinistere.tsx` |
| D'où viennent les listes officielles ? | `docs/referentiels/*.xlsx` → `scripts/build-referentiels.py` → `apps/api/src/modules/ministere/data/referentiels.json` |

Lancer les tests devant le jury : `cd apps\api` puis `npx jest src/modules/ministere` → **15 passed**.

## 4. Questions probables

| Question | Réponse |
|---|---|
| Qu'as-tu fait exactement ? | L'inscription en ligne complète (l'étudiant saisit sur le site toutes les informations du Ministère, contrôlées et enregistrées en base, recopiées dans sa fiche à l'admission), la déclaration Ministère (base, API, interface, formulaire, export, import) et la correction de la page Inscriptions Annuelles. L'ERP et la première version du formulaire de candidature existaient déjà. |
| Comment un nouvel étudiant s'inscrit ? | Sur le site : création du compte (email + code de vérification), formulaire en 3 pages, envoi. Le directeur pédagogique étudie le dossier et l'admet : la fiche étudiant est créée avec son code Apogée, son inscription annuelle et ses informations Ministère. |
| Et si l'étudiant se trompe ? | Le formulaire refuse la saisie avec un message clair, et le serveur refait les mêmes contrôles. Si une information manque malgré tout (ex. étudiant inscrit avant cette évolution), la déclaration l'affiche « à corriger » et la scolarité complète avec « Compléter ». |
| Qui remplit les 25 colonnes du fichier Ministère ? | **L'étudiant** au formulaire : identité (Massar/CNE, CIN ou passeport, nom, prénom, sexe, date de naissance, pays), diplôme d'accès, série et année du bac, spécialité, mention, lieu d'obtention, handicap, fonctionnaire. **L'ERP**, automatiquement : code filière (rattaché une fois pour toutes par la scolarité), niveau, situation N/R/P, 1re année d'inscription, pourcentage de bourse. **Par défaut « Non »**, modifiable par la scolarité avec « Compléter » : résident (cité universitaire) et mobilité, décidés par l'école après l'admission ; documents fournis et annexe sont facultatifs. |
| Qui accepte l'inscription ? | Le **directeur pédagogique** de l'école, dans « Admissions & Dossiers » (il décide aussi de la bourse). La scolarité ne valide pas les inscriptions : elle contrôle la déclaration, corrige si besoin et dépose le fichier au Ministère. |
| Pourquoi le CNE n'est pas toujours obligatoire ? | Il n'existe que pour les bacheliers marocains. Un étudiant étranger donne son passeport, et la déclaration utilise le code « be » exigé par le Ministère. |
| Les listes officielles sont en base ? | Non, dans un fichier de référence côté serveur, généré depuis les Excel du Ministère : ce sont des listes officielles en lecture seule. En base, on stocke seulement les valeurs choisies (ex. le code de chaque filière). |
| Et si le Ministère change ses listes ? | On remplace les Excel dans `docs/referentiels`, puis `python scripts/build-referentiels.py`. Aucun code à modifier. |
| Ça casse les autres modules ? | Non : uniquement des colonnes ajoutées, optionnelles ou avec une valeur par défaut, appliquées automatiquement au démarrage de l'API. |
| Qui peut faire quoi ? | Scolarité : tout, sur son école. Directeur pédagogique : contrôle, export, codes filières. Super admin et président : lecture de toutes les écoles. |
| Un diplômé, c'est quoi exactement ? | Un étudiant dont **toutes** les délibérations de la dernière année de la filière sont « VALIDE » pour l'année choisie. |
| N, R, P ? | Situation de l'étudiant : **N**ouveau (1re inscription), **R**edoublant, **P**romu (déjà inscrit les années précédentes). |
| Que se passe-t-il si l'import contient un étudiant déjà connu ? | Il est reconnu par son Massar, sa CNIE ou son passeport et **mis à jour**, sans doublon ; s'il appartient à une autre école, la ligne est refusée. |
| Les étudiants importés peuvent se connecter ? | Oui : un compte est créé, ils choisissent leur mot de passe avec « Mot de passe oublié » (code reçu par email). |
