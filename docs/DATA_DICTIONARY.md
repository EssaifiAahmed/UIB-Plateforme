# ERP-UIB Data Dictionary & Relationship Map

This document provides a technical deep-dive into the ERP-UIB database. It details the columns, data types, constraints, and relationships for every major table in the system.

---

## 1. Institutional Structure

### `Universite`
The root entity for the institutional hierarchy.
- **Columns:**
  - `id_univ` (Int, PK): Auto-incrementing identifier.
  - `nom_complet` (String): Full name of the university.
  - `acronyme` (String, Unique): Short code (e.g., "UIB").
  - `statut` (Enum): `PUBLIC`, `PRIVE`, or `SEMI_PUBLIC`.
- **Relations:**
  - `campus`: One-to-Many with `Campus`.
  - `ecoles`: One-to-Many with `Ecole`.
  - `presidents`: One-to-Many with `President`.

### `Campus`
Physical locations belonging to a university.
- **Columns:**
  - `id_campus` (Int, PK): Auto-incrementing identifier.
  - `universite_id` (Int, FK): Links to `Universite`.
  - `nom` (String): Name of the campus.
  - `ville` (String): City location.
  - `est_principal` (Boolean): Flag for the main campus.
- **Relations:**
  - `universite`: Many-to-One with `Universite`.
  - `ecoles`: Many-to-Many with `Ecole` via `EcoleCampus`.
  - `etudiants`: One-to-Many with `Etudiant`.

---

## 2. Identity & Roles

### `Personne`
Central table for all human entities in the system.
- **Columns:**
  - `id_personne` (Int, PK): Primary key.
  - `nom`, `prenom` (String): Name components.
  - `cin`, `passeport` (String, Unique, Nullable): Identity documents.
  - `email` (String, Unique): Primary contact email.
- **Relations:**
  - `compte`: One-to-One with `CompteUtilisateur`.
  - `etudiant`: One-to-One with `Etudiant`.
  - `professeur`: One-to-One with `Professeur`.
  - `agent_scolarite`: One-to-One with `AgentScolarite`.

### `CompteUtilisateur`
Security credentials linked to a `Personne`.
- **Columns:**
  - `personne_id` (Int, FK, Unique): Links back to the identity record.
  - `mot_de_passe_hash` (String): Encrypted password.
  - `status` (Enum): `ACTIF`, `INACTIF`, `SUSPENDU`.

---

## 3. Academic System

### `Filiere`
Specific degree programs (e.g., Computer Science).
- **Columns:**
  - `id_filiere` (Int, PK): Identifier.
  - `code` (String, Unique): e.g., "GL-2024".
  - `type` (Enum): `LICENCE`, `MASTER`, `CYCLE_INGENIEUR`, etc.
  - `duree_annees` (Int): Duration in years.
- **Relations:**
  - `departement`: Many-to-One with `Departement`.
  - `plans`: One-to-Many with `PlanEtude`.
  - `sections`: One-to-Many with `Section`.

### `Module` & `Element`
The components of a curriculum.
- **Module:**
  - `code`, `nom`: Identification.
  - `elements`: One-to-Many with `Element`.
- **Element:**
  - `module_id` (FK): Links to parent module.
  - `heures_cm`, `heures_td`, `heures_tp`: Breakdown of contact hours.
  - `note_eliminatoire` (Decimal): Minimum required score to avoid failure.

---

## 4. Student Management

### `Etudiant`
Role-specific data for students.
- **Columns:**
  - `personne_id` (Int, FK, Unique): Personal details link.
  - `code_apogee` (String, Unique): Student registration number.
  - `bac_note` (Decimal): High school exit grade.
- **Relations:**
  - `inscriptions`: One-to-Many with `InscriptionAnnuelle`.
  - `notes`: One-to-Many with `Note`.
  - `dossiers`: One-to-Many with `DossierFinancier`.

### `InscriptionAnnuelle`
Tracks a student's active status in a specific year.
- **Columns:**
  - `etudiant_id`, `annee_id`, `filiere_id`, `niveau_id`: Composite state.
  - `status` (Enum): `ACTIVE`, `VALIDEE`, `ABANDONNEE`, etc.
  - `est_redoublant` (Boolean): Indicates if the student is repeating the level.

---

## 5. Evaluation & Grades

### `Controle`
A specific assessment (quiz, exam, project).
- **Columns:**
  - `type` (Enum): `CONTROLE_CONTINU`, `EXAMEN_NORMAL`, etc.
  - `coefficient` (Decimal): Weight of this grade in the total.
  - `est_eliminatoire` (Boolean): If failed, the whole element may be failed.

### `Note`
The actual score awarded.
- **Columns:**
  - `controle_id`, `etudiant_id` (Composite Unique): One grade per student per exam.
  - `valeur` (Decimal): The score (0-20 scale usually).
  - `est_absent` (Boolean): Flag for missed exams.

---

## 6. Detailed Relationship Mapping (Foreign Keys)

| Child Table | Parent Table | Relationship Type | Join Column |
| :--- | :--- | :--- | :--- |
| `Campus` | `Universite` | Many-to-One | `universite_id` -> `id_univ` |
| `Ecole` | `Universite` | Many-to-One | `universite_id` -> `id_univ` |
| `Departement` | `Ecole` | Many-to-One | `ecole_id` -> `id_ecole` |
| `Filiere` | `Departement` | Many-to-One | `departement_id` -> `id_departement` |
| `Section` | `Filiere` | Many-to-One | `filiere_id` -> `id_filiere` |
| `Groupe` | `Section` | Many-to-One | `section_id` -> `id_section` |
| `Element` | `Module` | Many-to-One | `module_id` -> `id_module` |
| `InscriptionAnnuelle` | `Etudiant` | Many-to-One | `etudiant_id` -> `id_etudiant` |
| `AffectationEnseignant` | `Professeur` | Many-to-One | `prof_id` -> `id_prof` |
| `Seance` | `Salle` | Many-to-One | `salle_id` -> `id_salle` |

---

## 7. Complex Constraints & Business Rules

1.  **Identity Uniqueness:** Both `CIN` and `Passeport` are unique across all `Personne` records, but nullable to accommodate foreign students or those without one of the two.
2.  **Duplicate Inscriptions:** A student cannot have more than one `InscriptionAnnuelle` for the same `AnneeUniversitaire` (enforced via `@@unique([etudiant_id, annee_id])`).
3.  **Deliberation Uniqueness:** Only one deliberation can exist per year, filiere, level, semester, and campus to prevent conflicting results.
4.  **Financial Files:** One `DossierFinancier` per student per year. It calculates `montant_net` by subtracting `montant_bourse` from `montant_total`.
