import { useEffect } from 'react';
import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import Landing from './pages/Landing';
import Movies from './pages/Movies';
import Watch from './pages/Watch';
import Upload from './pages/Upload';
import LetterEditor from './pages/LetterEditor';
import Series from './pages/Series';
import AskAI from './components/AskAI';
import XmasIntro from './components/XmasIntro';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <XmasIntro />
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/movies" element={<Movies />} />
        <Route path="/watch/:id" element={<Watch />} />
        <Route path="/upload" element={<Upload />} />
        <Route path="/letter" element={<LetterEditor />} />
        <Route path="/series/:id" element={<Series />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <AskAI />
    </>
  );
}
