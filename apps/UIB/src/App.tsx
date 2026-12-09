import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import HomePage from "./pages/Home";
import CampusPage from "./pages/Campus";
import InscriptionPage from "./pages/Inscription";
import LoginRegister from "./pages/LoginRegister";
import SuiviCandidature from "./pages/SuiviCandidature";
import ForgotPassword from "./pages/ForgotPassword";
import ContactPage from "./pages/Contact";
import VieEstudiantine from "./pages/VieEstudiantine";
import Presentation from "./pages/Universite/Presentation";
import MotDuPresident from "./pages/Universite/MotDuPresident";
import Organigramme from "./pages/Universite/Organigramme";
import Chiffres from "./pages/Universite/Chiffres";
import Galerie from "./pages/Universite/Galerie";
import Actualites from "./pages/Actualites";
import ActualiteDetails from "./pages/ActualiteDetails";
import AvisImportants from "./pages/AvisImportants";
import AvisDetails from "./pages/AvisDetails";
import Recherche from "./pages/Recherche";
import FiliereDetails from "./pages/FiliereDetails";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import ProgressBar from "@/components/ProgressBar";
import RecuCandidature from "@/pages/RecuCandidature";
import PiecesAFournir from "@/pages/PiecesAFournir";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Router>
        <ProgressBar />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/campus" element={<CampusPage />} />
          <Route path="/inscription" element={<InscriptionPage />} />
          <Route path="/suivi-candidature" element={<SuiviCandidature />} />
          <Route path="/recu-candidature" element={<RecuCandidature />} />
          <Route path="/pieces-a-fournir" element={<PiecesAFournir />} />
          <Route path="/login-register" element={<LoginRegister />} />
          <Route path="/mot-de-passe-oublie" element={<ForgotPassword />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/vie-estudiantine" element={<VieEstudiantine />} />
          <Route path="/universite/presentation" element={<Presentation />} />
          <Route path="/universite/mot-du-president" element={<MotDuPresident />} />
          <Route path="/universite/organigramme" element={<Organigramme />} />
          <Route path="/universite/chiffres" element={<Chiffres />} />
          <Route path="/universite/galerie" element={<Galerie />} />
          <Route path="/actualites" element={<Actualites />} />
          <Route path="/actualites/:slug" element={<ActualiteDetails />} />
          <Route path="/avis-importants" element={<AvisImportants />} />
          <Route path="/avis/:id" element={<AvisDetails />} />
          <Route path="/recherche" element={<Recherche />} />
          <Route path="/filiere/:code" element={<FiliereDetails />} />
        </Routes>
      </Router>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;

