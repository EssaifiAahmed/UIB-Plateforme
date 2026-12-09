import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { PrismaModule } from "./prisma/prisma.module";
import { UsersModule } from "./users/users.module";
import { AuthModule } from "./auth/auth.module";
import { UniversitesModule } from "./modules/universites/universites.module";
import { CampusModule } from "./modules/campus/campus.module";
import { EcolesModule } from "./modules/ecoles/ecoles.module";
import { DepartementsModule } from "./modules/departements/departements.module";
import { FilieresModule } from "./modules/filieres/filieres.module";
import { NiveauxEtudeModule } from "./modules/niveaux-etude/niveaux-etude.module";
import { LaboratoiresModule } from "./modules/laboratoires/laboratoires.module";
import { EtudiantsModule } from "./modules/etudiants/etudiants.module";
import { ProfesseursModule } from "./modules/professeurs/professeurs.module";
import { ModulesModule } from "./modules/modules/modules.module";
import { ElementsModule } from "./modules/elements/elements.module";
import { PlanEtudesModule } from "./modules/plan-etudes/plan-etudes.module";
import { ElementFilieresModule } from "./modules/element-filieres/element-filieres.module";
import { AnneesUniversitairesModule } from "./modules/annees-universitaires/annees-universitaires.module";
import { PeriodesModule } from "./modules/periodes/periodes.module";
import { SectionsModule } from "./modules/sections/sections.module";
import { GroupesModule } from "./modules/groupes/groupes.module";
import { InscriptionsAnnuellesModule } from "./modules/inscriptions-annuelles/inscriptions-annuelles.module";
import { SallesModule } from "./modules/salles/salles.module";
import { AffectationsEnseignantsModule } from "./modules/affectations-enseignants/affectations-enseignants.module";
import { CalendriersAcademiquesModule } from "./modules/calendriers-academiques/calendriers-academiques.module";
import { SeancesModule } from "./modules/seances/seances.module";
import { SessionsExamensModule } from "./modules/sessions-examens/sessions-examens.module";
import { ControlesModule } from "./modules/controles/controles.module";
import { NotesModule } from "./modules/notes/notes.module";
import { DeliberationsModule } from "./modules/deliberations/deliberations.module";
import { ResultatsModule } from "./modules/resultats/resultats.module";
import { AbsencesModule } from "./modules/absences/absences.module";
import { TransfertsCampusModule } from "./modules/transferts-campus/transferts-campus.module";
import { BoursesModule } from "./modules/bourses/bourses.module";
import { DossiersFinanciersModule } from "./modules/dossiers-financiers/dossiers-financiers.module";
import { PaiementsModule } from "./modules/paiements/paiements.module";
import { DemandesCongesModule } from "./modules/demandes-conges/demandes-conges.module";
import { HeuresEnseignementModule } from "./modules/heures-enseignement/heures-enseignement.module";
import { DocumentsOfficielsModule } from "./modules/documents-officiels/documents-officiels.module";
import { DemandesDocumentsModule } from "./modules/demandes-documents/demandes-documents.module";
import { NotificationsModule } from "./modules/notifications/notifications.module";
import { MessagesModule } from "./modules/messages/messages.module";
import { AdmissionModule } from "./modules/admission/admission.module";
import { AppCacheModule } from "./infra/cache/cache.module";
import { QueuesModule } from "./infra/queues/queues.module";
import { MailModule } from "./infra/mail/mail.module";
import { FilesModule } from "./infra/files/files.module";
import { FinanceModule } from "./modules/finance/finance.module";
import { AccountsModule } from "./modules/accounts/accounts.module";
import { AcademicClosuresModule } from "./modules/academic-closures/academic-closures.module";
import { CahiersTextesModule } from "./modules/cahiers-textes/cahiers-textes.module";
import { MinistereModule } from "./modules/ministere/ministere.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ".env.development",
    }),
    PrismaModule,
    AppCacheModule,
    QueuesModule,
    MailModule,
    FilesModule,
    UsersModule,
    AuthModule,
    UniversitesModule,
    CampusModule,
    EcolesModule,
    DepartementsModule,
    FilieresModule,
    NiveauxEtudeModule,
    LaboratoiresModule,
    EtudiantsModule,
    ProfesseursModule,
    ModulesModule,
    ElementsModule,
    PlanEtudesModule,
    ElementFilieresModule,
    AnneesUniversitairesModule,
    PeriodesModule,
    SectionsModule,
    GroupesModule,
    InscriptionsAnnuellesModule,
    SallesModule,
    AffectationsEnseignantsModule,
    CalendriersAcademiquesModule,
    SeancesModule,
    SessionsExamensModule,
    ControlesModule,
    NotesModule,
    DeliberationsModule,
    ResultatsModule,
    AbsencesModule,
    TransfertsCampusModule,
    BoursesModule,
    DossiersFinanciersModule,
    PaiementsModule,
    DemandesCongesModule,
    HeuresEnseignementModule,
    DocumentsOfficielsModule,
    DemandesDocumentsModule,
    NotificationsModule,
    MessagesModule,
    AdmissionModule,
    FinanceModule,
    AccountsModule,
    AcademicClosuresModule,
    CahiersTextesModule,
    MinistereModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}


