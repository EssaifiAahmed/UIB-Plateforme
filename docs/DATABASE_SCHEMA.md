# ERP-UIB Database Schema Documentation

This document provides a comprehensive overview of the database schema for the ERP-UIB system. The schema is designed using Prisma and PostgreSQL, organized into several functional modules to handle institutional management, academic progression, and administrative workflows.

## 1. Overview
The schema uses a centralized `Personne` model for identity, which is then extended through specific role models (Etudiant, Professeur, etc.) via one-to-one relationships. This ensures a clean separation between personal data and role-specific professional/academic data.

---

## 2. Functional Modules

### 2.1 Institutional Structure
Defines the hierarchy of the organization from the university level down to specific study programs.

*   **Universite:** The top-level entity.
*   **Campus:** Geographical locations associated with a university.
*   **Ecole:** Educational units (Faculties or Schools) within a university.
*   **Departement:** Administrative units within a school.
*   **Filiere:** Specific study programs (e.g., Licence, Master, Cycle Ingénieur).
*   **NiveauEtude:** Academic levels (Year 1, Year 2, etc.).

### 2.2 Identity & Access Management
Handles users, authentication, and security auditing.

*   **Personne:** Centralized repository for personal information (Name, CIN, Email, etc.).
*   **CompteUtilisateur:** Credentials and account status (linked to Personne).
*   **AuditLog:** Tracks system actions for security and debugging.
*   **Roles:** Specific models for different types of users:
    *   `SuperAdmin`, `President`, `DirecteurPedagogique`, `AgentScolarite`, `AgentRH`, `AgentFinance`.

### 2.3 Academic System & Curriculum
Defines what is taught and how it is structured.

*   **Module:** A collection of educational elements.
*   **Element:** Specific subjects or components within a module (CM, TD, TP).
*   **PlanEtude:** Maps modules to specific filieres, years, and semestres.
*   **Section & Groupe:** Physical/Administrative organization of students (e.g., Section A, Group 1).

### 2.4 Student Management
Covers the student lifecycle from registration to graduation.

*   **Etudiant:** Core student profile (Massar/Apogee codes, Bac information).
*   **InscriptionAnnuelle:** Tracks student registration for a specific year, level, and filiere.
*   **Bourse:** Management of scholarships and financial aid.
*   **TransfertCampus:** Tracks student movement between different campuses.

### 2.5 Faculty & Human Resources
Manages teaching staff and their assignments.

*   **Professeur:** Core faculty profile (Status: Permanent/Vacataire, Contract type).
*   **AffectationEnseignant:** Links professors to specific elements (subjects) and groups for an academic year.
*   **HeuresEnseignement:** Tracks teaching load (CM/TD/TP hours).
*   **DemandeConge:** Workflow for leave requests (soumission -> approval by DP -> validation by RH).

### 2.6 Evaluation & Results
The grading and deliberation system.

*   **SessionExamen:** Normal or Rattrapage sessions.
*   **Controle:** Specific evaluations (CC, TP, Examen).
*   **Note:** Individual grades for students.
*   **ResultatElement:** Calculated final results for a specific element.
*   **Deliberation:** The formal process of validating results (Jury members, PVs).
*   **Resultat:** Final decision (VALIDE/NON_VALIDE) and mention for a level/year.

### 2.7 Logistics & Finance
*   **Salle:** Physical rooms with types (Amphi, Labo, etc.) and capacities.
*   **CalendrierAcademique & Seance:** The timetable/scheduling system.
*   **DossierFinancier:** Tracks total fees, scholarship deductions, and net amount.
*   **Paiement:** Individual transactions linked to a financial file.

---

## 3. Key Enumerations (Enums)
Important state and type definitions used across the system:

| Enum | Key Values |
| :--- | :--- |
| **StatutInscription** | EN_ATTENTE, VALIDEE, ACTIVE, ABANDONNEE, etc. |
| **TypeFiliere** | PREPA, LICENCE, MASTER, CYCLE_INGENIEUR |
| **StatutProf** | PERMANENT, VACATAIRE |
| **TypeSession** | NORMALE, RATTRAPAGE |
| **DecisionJury** | VALIDE, NON_VALIDE |
| **StatutFinancier** | SOLDE, PARTIELLEMENT_PAYE, EN_RETARD |

---

## 4. Notable Design Decisions
Based on the current schema structure and internal annotations:

1.  **Strict Semestre Logic:** The system strictly uses a 2-semestre per year logic (S1/S2), as confirmed in recent updates.
2.  **Role Specialization:** The use of distinct models for `ChefFiliere` and `CoordinateurFiliere` allows tracking these responsibilities over time with start/end dates.
3.  **Jury Composition:** `MembreJury` can be either a `Professeur` or a `DirecteurPedagogique`, supporting flexible committee structures.
4.  **Integrated Financials:** The `DossierFinancier` is directly linked to the student's `Bourse`, allowing for automatic calculation of net amounts.
5.  **Multi-Campus Support:** The schema explicitly handles multi-campus deployments with specific campus-level assignments for departments and students.

---

## 5. Potential Discussion Points for Schema Review
*   **Module Prerequisites:** The `ModulePrerequis` model was recently removed; is this alignment correct for all faculties?
*   **Eliminatory Marks:** `Element.note_eliminatoire` and `Controle.est_eliminatoire` - how are these applied during automated deliberation?
*   **Absence Justification:** The `Absence` model handles both students and (via a separate correction) mentions of faculty tracking.
