# Présenter la « Déclaration Ministère » (≈ 8 minutes)

## Avant de commencer (5 minutes avant)

```powershell
powershell -ExecutionPolicy Bypass -File scripts\setup-local.ps1 -Reset   # données de démo propres
powershell -ExecutionPolicy Bypass -File scripts\start-demo.ps1
```

- Se connecter avec **`scolarite@uib.ma`** / `password123`, puis ouvrir le menu **Declaration Ministere**.
- Garder sous la main le fichier `docs\demo\liste_des_etudiants_exemple.xlsx` et un dossier `docs\referentiels` ouvert.
- Navigateur en plein écran (F11), zoom à 100 %.

## Déroulé

### 1. Le problème (1 min)

> « Chaque année, l'université dépose au Ministère la liste de ses étudiants et de ses diplômés, dans un Excel au
> format imposé : 25 colonnes, chacune avec une nomenclature officielle (249 pays, 83 provinces, 143 séries du bac,
> 69 filières accréditées). Aujourd'hui, la scolarité remplit ce fichier à la main, et un dépôt avec des erreurs est refusé. »

Montrer rapidement `docs\referentiels\liste_des_etudiants.xls` (le gabarit officiel).

### 2. Le contrôle de conformité (2 min) — onglet *Étudiants inscrits*

- Les 3 cartes : inscrits à déclarer, lignes conformes, **1 ligne à corriger**.
- Montrer l'anomalie de **Nadia Berrada** : « Lieu d'obtention du diplôme d'accès obligatoire ».
- Souligner que l'ERP **déduit déjà** ce qu'il peut : situation N/R/P à partir de l'historique (Amine est « L3 · Promu »),
  mention à partir de la mention du bac, « be » pour les étudiants étrangers, taux de bourse…

### 3. Corriger en direct (1 min)

- **Compléter** sur Nadia, champ *Lieu d'obtention* : taper `rab` puis choisir **Préfecture: Rabat** dans la liste.
- Montrer au passage : listes de recherche sur les nomenclatures, nom arabe saisi de droite à gauche, séries du bac groupées.
- Enregistrer : le compteur passe à **0 à corriger, 100 % conforme**.
- *(Optionnel)* taper une province qui n'existe pas : le serveur refuse avec un message clair.

### 4. L'export officiel (1 min)

- **Exporter la liste des étudiants (.xlsx)** puis ouvrir le fichier : en-têtes **identiques au gabarit du Ministère**,
  prêt à déposer.
- Onglet **Diplômés** : Amine (L3, S5 et S6 validés) apparaît automatiquement. Exporter.

### 5. Rattachement des filières (30 s) — onglet *Codes filières*

> « Chaque filière de l'ERP est rattachée à son code accrédité. Le système le propose seul, en comparant
> l'intitulé, le type de diplôme, l'école et le campus. »

### 6. L'import (1 min 30) — onglet *Import Excel*

- Choisir `docs\demo\liste_des_etudiants_exemple.xlsx` puis **Contrôler** : 2 lignes valides, 1 ligne en erreur avec
  10 anomalies expliquées. **Rien n'est encore écrit.**
- **Importer les lignes valides** : 2 étudiants créés (dont un étudiant sénégalais avec passeport et « be »),
  inscrits, affectés à une section, avec un compte.
- Revenir sur *Étudiants inscrits* : ils y sont, et conformes.

### 7. Qualité et sécurité (1 min)

- Chaque agent ne voit et ne modifie **que son école** (testé : un agent Santé reçoit un refus 403 sur un étudiant
  d'une autre école, et un import ne peut pas modifier un étudiant d'ailleurs).
- Règles métier isolées et **testées automatiquement** (12 tests), parcours complet vérifié dans un navigateur automatisé.
- Installation en une commande (Docker + script), API documentée dans Swagger (<http://localhost:3005>).
- Historique Git propre : un commit par étape, messages explicites (`git log --oneline`).

## Questions probables

| Question | Réponse |
|---|---|
| Et si le Ministère change ses listes ? | On remplace les Excel dans `docs/referentiels`, puis `python scripts/build-referentiels.py`. Aucun code à modifier. |
| Ça casse les autres modules ? | Non : uniquement des colonnes ajoutées, optionnelles ou avec une valeur par défaut, appliquées automatiquement au démarrage. |
| Qui peut faire quoi ? | Scolarité : tout, sur son école. Directeur pédagogique : contrôle, export, codes filières. Super admin et président : lecture de toutes les écoles. |
| Un diplômé, c'est quoi exactement ? | Un étudiant dont **toutes** les délibérations de la dernière année de la filière sont « VALIDE » pour l'année choisie. |
