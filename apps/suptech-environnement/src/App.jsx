import { Routes, Route } from 'react-router-dom';
import { useEffect } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import About from './pages/About';
import Programs from './pages/Programs';
import ProgramDetail from './pages/ProgramDetail';
import Contact from './pages/Contact';
import News from './pages/News';
import NewsDetail from './pages/NewsDetail';
import AcademicLife from './pages/AcademicLife';
import Campus from './pages/Campus';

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
      <Navbar />
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/a-propos" element={<About />} />
          <Route path="/formations" element={<Programs />} />
          <Route path="/formations/:id" element={<ProgramDetail />} />
          <Route path="/pre-inscription" element={<RedirectToUIB />} />
          <Route path="/actualites" element={<News />} />
          <Route path="/actualites/:slug" element={<NewsDetail />} />
          <Route path="/vie-academique" element={<AcademicLife />} />
          <Route path="/campus" element={<Campus />} />
          <Route path="/contact" element={<Contact />} />
        </Routes>
      </div>
      <Footer />
    </div>
  );
}
