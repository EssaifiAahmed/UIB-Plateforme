import { Routes, Route, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import About from './pages/About';
import Programs from './pages/Programs';
import ProgramDetail from './pages/ProgramDetail';
import Contact from './pages/Contact';
import StudentLife from './pages/StudentLife';
import News from './pages/News';
import NewsDetail from './pages/NewsDetail';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

const UIB_URL = 'http://localhost:5173/inscription';

function RedirectToUIB() {
  useEffect(() => {
    window.location.href = UIB_URL;
  }, []);
  return null;
}

export default function App() {
  return (
    <div className="min-h-screen flex flex-col">
      <ScrollToTop />
      <Navbar />
      <div className="flex-1">
        <AnimatePresence mode="wait">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/a-propos" element={<About />} />
            <Route path="/formations" element={<Programs />} />
            <Route path="/formations/:id" element={<ProgramDetail />} />
            <Route path="/pre-inscription" element={<RedirectToUIB />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/vie-etudiante" element={<StudentLife />} />
            <Route path="/actualites" element={<News />} />
            <Route path="/actualites/:slug" element={<NewsDetail />} />
          </Routes>
        </AnimatePresence>
      </div>
      <Footer />
    </div>
  );
}
