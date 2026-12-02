# ERP-UIB Backend Architecture Documentation

This document explains the technical architecture, modular structure, and data flow of the NestJS backend application for the ERP-UIB system.

---

## 1. Technical Stack
- **Framework:** NestJS (Node.js)
- **Language:** TypeScript
- **ORM:** Prisma
- **Environment Management:** `@nestjs/config` (using `.env.development`)
- **Core Infrastructure:**
  - **Cache:** `AppCacheModule` (Internal caching logic)
  - **Queues:** `QueuesModule` (Background processing/Async tasks)
  - **Mail:** `MailModule` (Notifications and communication)
  - **Files:** `FilesModule` (Document storage and management)

---

## 2. Project Structure
The backend follows the standard NestJS modular architecture, where each functional area is encapsulated in its own module.

### Directory Overview (`apps/api/src/`)
- `/auth`: Authentication and Authorization logic (JWT, Passport).
- `/users`: Core user management and profile handling.
- `/prisma`: Centralized Prisma client and database connection logic.
- `/common`: Shared decorators, filters, interceptors, and utilities.
- `/infra`: Infrastructure layers (Cache, Queues, Mail, File storage).
- `/modules`: **The Business Logic Layer.** Contains 40+ domain-specific modules.

---

## 3. Modular Architecture (Business Logic)
Every domain module (e.g., `Etudiants`, `Professeurs`, `Notes`) typically follows this internal structure:

1.  **Module File (`*.module.ts`):** Defines imports, controllers, and providers (services) for that domain.
2.  **Controller (`*.controller.ts`):** Handles incoming HTTP requests, defines routes, and validates input using DTOs.
3.  **Service (`*.service.ts`):** Contains the actual business logic and interacts with the `PrismaService` to perform DB operations.
4.  **DTOs (`/dto/*.dto.ts`):** Data Transfer Objects that define the shape of data for requests and responses.

### Example Flow: `EtudiantsModule`
- **Route:** `GET /etudiants/:id`
- **Controller:** `EtudiantsController` receives the request and extracts the ID.
- **Service:** `EtudiantsService` queries the Prisma database using `prisma.etudiant.findUnique(...)`.
- **Response:** The service returns the student data (often joined with `Personne` data) back to the controller, which sends it to the client.

---

## 4. Key Architectural Patterns

### 1. Centralized Database Access
The `PrismaModule` is a global module that provides the `PrismaService`. This ensures that all modules share the same database connection pool and configuration.

### 2. Infrastructure Abstraction
Modules like `MailModule` and `FilesModule` (found in `/infra`) abstract away the complexity of third-party integrations. For example, a service needing to send an email doesn't need to know how the mailer is configured; it just calls the `MailService`.

### 3. Comprehensive Domain Coverage
The system is highly granular, with separate modules even for complex join entities like `ElementFilieres` and `PlanEtudes`. This allows for highly specific business logic for each aspect of the academic lifecycle.

---

## 5. Main Modules Summary

| Module Group | Examples | Description |
| :--- | :--- | :--- |
| **Identity** | `Auth`, `Users` | Security, login, and user profiles. |
| **Institutional** | `Universites`, `Campus`, `Ecoles`, `Departements` | Physical and administrative hierarchy. |
| **Academic** | `Filieres`, `Modules`, `Elements`, `PlanEtudes` | Curriculum and study program structure. |
| **Pedagogical** | `Sections`, `Groupes`, `Seances`, `Calendriers` | Timetabling and student organization. |
| **Lifecycle** | `Etudiants`, `InscriptionsAnnuelles`, `Transferts` | Student progression and administrative tasks. |
| **Evaluation** | `Controles`, `Notes`, `Deliberations`, `Resultats` | The grading and formal validation system. |
| **Administrative** | `Professeurs`, `DemandesConges`, `DocumentsOfficiels` | HR and document workflow management. |
| **Financial** | `DossiersFinanciers`, `Paiements`, `Bourses` | Fees, scholarships, and payment tracking. |

---

## 6. Development Workflow
- **Migrations:** Managed via the `packages/database` package.
- **Testing:** Uses Jest for unit and integration testing (`*.spec.ts` files).
- **Environment:** Dedicated development configuration (`.env.development`) is loaded automatically in the `AppModule`.
