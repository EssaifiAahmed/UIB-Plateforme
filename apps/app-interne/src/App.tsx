import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import SignIn from './pages/SignIn';
import StudentLayout from './components/layout/StudentLayout';
import Profile from './pages/student/Profile';
import Grades from './pages/student/Grades';
import Attendance from './pages/student/Attendance';
import Documents from './pages/student/Documents';
import Schedule from './pages/student/Schedule';
import Payments from './pages/student/Payments';
import ServicePayments from './pages/student/ServicePayments';
import TeacherLayout from './components/layout/TeacherLayout';
import TeacherDashboard from './pages/teacher/Dashboard';
import TeacherAbsences from './pages/teacher/Absences';
import TeacherGrades from './pages/teacher/Grades';
import TeacherLogbook from './pages/teacher/Logbook';
import TeacherProfile from './pages/teacher/Profile';
import TeacherStudents from './pages/teacher/Students';
import FinanceLayout from './components/layout/FinanceLayout';
import FinanceDashboard from './pages/finance/Dashboard';
import PaymentsPageFinance from './pages/finance/Payments';
import InvoicesPage from './pages/finance/Invoices';
import ScholarshipsPage from './pages/finance/Scholarships';
import ReportsPage from './pages/finance/Reports';
import StudentServicesPage from './pages/finance/StudentServices';
import StudentBalancesPage from './pages/finance/StudentBalances';
import ForgotPassword from './pages/ForgotPassword';
import ScolariteLayout from './components/layout/ScolariteLayout';
import ScolariteDashboard from './pages/scolarite/Dashboard';
import StudentsPage from './pages/scolarite/Students';
import PlanningPage from './pages/scolarite/Planning';
import DocumentsPage from './pages/scolarite/Documents';
import DocumentTypesPage from './pages/scolarite/DocumentTypes';
import InscriptionsPage from './pages/scolarite/Inscriptions';
import NotificationsPage from './pages/scolarite/Notifications';
import PrepaTransitionPage from './pages/scolarite/PrepaTransition';
import ScolariteAbsencesPage from './pages/scolarite/Absences';
import DeclarationMinistere from './pages/scolarite/DeclarationMinistere';
import PresidentLayout from './components/layout/PresidentLayout';
import PresidentDashboard from './pages/president/Dashboard';
import PresidentCampusKpis from './pages/president/CampusKpis';
import SuperAdminLayout from './components/layout/SuperAdminLayout';
import SuperAdminDashboard from './pages/super-admin/Dashboard';
import AccountsPage from './pages/super-admin/Accounts';
import AcademicYearsPage from './pages/super-admin/AcademicYears';
import ProfessorAccessPage from './pages/super-admin/ProfessorAccess';
import StudentProfileAccess from './pages/super-admin/StudentProfileAccess';

import DpLayout from './components/layout/DpLayout';
import DashboardDP from './pages/dp/DashboardDP';
import AdmissionsView from './pages/dp/AdmissionsView';
import DossiersEtudiants from './pages/dp/ExportsDossiers';
import EtudiantsList from './pages/dp/EtudiantsList';
import ProfesseursManage from './pages/dp/ProfesseursManage';
import FormationsManage from './pages/dp/FormationsManage';
import FiliereCapacities from './pages/dp/FiliereCapacities';
import CahiersTextesView from './pages/dp/CahiersTextesView';
import DeliberationsManage from './pages/dp/DeliberationsManage';
import AcademicClosurePage from './pages/dp/AcademicClosure';
import NotesManage from './pages/dp/NotesManage';
import ModuleAbsenceLimits from './pages/dp/ModuleAbsenceLimits';
import SettingsPage from './pages/Settings';

import { AuthProvider, useAuth, Role } from './context/AuthContext';


const ProtectedRoute: React.FC<{ children: React.ReactNode; roles?: Role[] }> = ({ children, roles }) => {
  const { isAuthenticated, loading, hasRole } = useAuth();

  if (loading) return <div>Chargement...</div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  if (roles && !roles.some(role => hasRole(role))) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<SignIn />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          <Route path="/president" element={
            <ProtectedRoute roles={[Role.PRESIDENT, Role.SUPER_ADMIN]}>
              <PresidentLayout />
            </ProtectedRoute>
          }>
            <Route index element={<Navigate to="/president/dashboard" replace />} />
            <Route path="dashboard" element={<PresidentDashboard />} />
            <Route path="campus/:campusSlug" element={<PresidentCampusKpis />} />
            <Route path="dossiers" element={<DossiersEtudiants choixEcole />} />
          </Route>

          <Route path="/super-admin" element={
            <ProtectedRoute roles={[Role.SUPER_ADMIN]}>
              <SuperAdminLayout />
            </ProtectedRoute>
          }>
            <Route index element={<Navigate to="/super-admin/dashboard" replace />} />
            <Route path="dashboard" element={<SuperAdminDashboard />} />
            <Route path="accounts" element={<AccountsPage />} />
            <Route path="professors" element={<ProfessorAccessPage />} />
            <Route path="academic-years" element={<AcademicYearsPage />} />
            <Route path="student-profile" element={<StudentProfileAccess />} />
          </Route>

          <Route path="/student" element={
            <ProtectedRoute roles={[Role.ETUDIANT, Role.SUPER_ADMIN]}>
              <StudentLayout />
            </ProtectedRoute>
          }>
            <Route index element={<Navigate to="/student/profile" replace />} />
            <Route path="profile" element={<Profile />} />
            <Route path="grades" element={<Grades />} />
            <Route path="schedule" element={<Schedule />} />
            <Route path="attendance" element={<Attendance />} />
            <Route path="payments" element={<Payments />} />
            <Route path="service-payments" element={<ServicePayments />} />
            <Route path="documents" element={<Documents />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          <Route path="/dp" element={
            <ProtectedRoute roles={[Role.DIRECTEUR_PEDAGOGIQUE, Role.SUPER_ADMIN]}>
              <DpLayout />
            </ProtectedRoute>
          }>
            <Route index element={<Navigate to="/dp/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardDP />} />
            <Route path="admissions" element={<AdmissionsView />} />
            <Route path="etudiants" element={<EtudiantsList />} />
            <Route path="professeurs" element={<ProfesseursManage />} />
            <Route path="formations" element={<FormationsManage />} />
            <Route path="capacites" element={<FiliereCapacities />} />
            <Route path="cahiers-textes" element={<CahiersTextesView />} />
            <Route path="notes" element={<NotesManage />} />
            <Route path="seuils-absences" element={<ModuleAbsenceLimits />} />
            <Route path="deliberations" element={<DeliberationsManage />} />
            <Route path="cloture-academique" element={<AcademicClosurePage />} />
            <Route path="ministere" element={<DeclarationMinistere />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          {/* Teacher Portal Routes */}
          <Route path="/teacher" element={
            <ProtectedRoute roles={[Role.PROFESSEUR, Role.SUPER_ADMIN]}>
              <TeacherLayout />
            </ProtectedRoute>
          }>
            <Route index element={<Navigate to="/teacher/dashboard" replace />} />
            <Route path="profile" element={<TeacherProfile />} />
            <Route path="dashboard" element={<TeacherDashboard />} />
            <Route path="students" element={<TeacherStudents />} />
            <Route path="absences" element={<TeacherAbsences />} />
            <Route path="logbook" element={<TeacherLogbook />} />
            <Route path="grades" element={<TeacherGrades />} />
          </Route>


          {/* Finance Portal Routes */}
          <Route path="/finance" element={
            <ProtectedRoute roles={[Role.AGENT_FINANCE, Role.SUPER_ADMIN]}>
              <FinanceLayout />
            </ProtectedRoute>
          }>
            <Route index element={<Navigate to="/finance/dashboard" replace />} />
            <Route path="dashboard" element={<FinanceDashboard />} />
            <Route path="payments" element={<PaymentsPageFinance />} />
            <Route path="student-balances" element={<StudentBalancesPage />} />
            <Route path="invoices" element={<InvoicesPage />} />
            <Route path="scholarships" element={<ScholarshipsPage />} />
            <Route path="student-services" element={<StudentServicesPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<div>En construction...</div>} />
          </Route>

          {/* Scolarite Portal Routes */}
          <Route path="/scolarite" element={
            <ProtectedRoute roles={[Role.AGENT_SCOLARITE, Role.SUPER_ADMIN]}>
              <ScolariteLayout />
            </ProtectedRoute>
          }>
            <Route index element={<Navigate to="/scolarite/dashboard" replace />} />
            <Route path="dashboard" element={<ScolariteDashboard />} />
            <Route path="students" element={<StudentsPage />} />
            <Route path="planning" element={<PlanningPage />} />
            <Route path="absences" element={<ScolariteAbsencesPage />} />
            <Route path="documents" element={<DocumentsPage />} />
            <Route path="document-types" element={<DocumentTypesPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="prepa-transition" element={<PrepaTransitionPage />} />
            <Route path="inscriptions" element={<InscriptionsPage />} />
            <Route path="dossiers" element={<DossiersEtudiants />} />
            <Route path="ministere" element={<DeclarationMinistere />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
