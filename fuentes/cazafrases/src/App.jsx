import { HashRouter as Router, Route, Routes } from 'react-router-dom';
import ScrollToTop from './components/ScrollToTop';
import Home from './pages/Home';
import Juego from './pages/Juego';
import Ranking from './pages/Ranking';
import Docente from './pages/Docente';

function NoEncontrada() {
  return (
    <div className="min-h-screen dotted-bg flex flex-col items-center justify-center gap-3 px-4 text-center">
      <h1 className="font-display font-extrabold text-navy text-3xl">Página no encontrada</h1>
      <a href="#/" className="text-navy underline">Volver al inicio</a>
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/juego" element={<Juego />} />
        <Route path="/ranking" element={<Ranking />} />
        <Route path="/docente" element={<Docente />} />
        <Route path="*" element={<NoEncontrada />} />
      </Routes>
    </Router>
  );
}
