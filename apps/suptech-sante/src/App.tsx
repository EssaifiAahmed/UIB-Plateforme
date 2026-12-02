import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import LandingPage from './pages/LandingPage'
import FormationInitialePage from './pages/FormationPage'
import FormationContinuePage from './pages/FormationContinuePage'
import EspaceEtudiantPage from './pages/EspaceEtudiantPage'
import FiliereDetailPage from './pages/FiliereDetailPage'
import AboutPage from './pages/AboutPage'
import ActualitesPage from './pages/ActualitesPage'
import ActualiteDetailPage from './pages/ActualiteDetailPage'

const UIB_URL = 'http://localhost:5173/inscription'
const queryClient = new QueryClient()

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/formation-initiale" element={<FormationInitialePage />} />
          <Route path="/formation-continue" element={<FormationContinuePage />} />
          <Route path="/formation/:code" element={<FiliereDetailPage />} />
          <Route path="/pre-inscription" element={<RedirectToUIB />} />
          <Route path="/espace-etudiant" element={<EspaceEtudiantPage />} />
          <Route path="/a-propos" element={<AboutPage />} />
          <Route path="/actualites" element={<ActualitesPage />} />
          <Route path="/actualites/:slug" element={<ActualiteDetailPage />} />
          <Route path="/formation" element={<Navigate to="/formation-initiale" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

function RedirectToUIB() {
  useEffect(() => {
    window.location.href = UIB_URL
  }, [])
  return null
}

export default App
