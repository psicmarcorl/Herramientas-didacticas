import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { HashRouter as Router, Navigate, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import ProtectedRoute from '@/components/ProtectedRoute';
import Login from '@/pages/Login';
import ForgotPassword from '@/pages/ForgotPassword';
import Panel from '@/pages/Panel';
import Materia from '@/pages/Materia';
import NuevaMateria from '@/pages/NuevaMateria';
import DuplicarMateria from '@/pages/DuplicarMateria';
import CargarExcel from '@/pages/CargarExcel';
import EscribirListado from '@/pages/EscribirListado';
import Listado from '@/pages/Listado';
import Equipos from '@/pages/Equipos';
import BaseRubrica from '@/pages/BaseRubrica';
import RubricaIA from '@/pages/RubricaIA';
import Criterios from '@/pages/Criterios';
import EvaluarAlumno from '@/pages/EvaluarAlumno';
import EvaluarEquipo from '@/pages/EvaluarEquipo';
import Ajustes from '@/pages/Ajustes';
// Add page imports here

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Redirect to login automatically
      navigateToLogin();
      return null;
    }
  }

  // Render the main app
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />}>
        <Route path="/" element={<Panel />} />
        <Route path="/ajustes" element={<Ajustes />} />
        <Route path="/nueva-rubrica" element={<BaseRubrica />} />
        <Route path="/materia/nueva" element={<NuevaMateria />} />
        <Route path="/materia/:id" element={<Materia />} />
        <Route path="/materia/:id/duplicar" element={<DuplicarMateria />} />
        <Route path="/materia/:id/listado" element={<CargarExcel />} />
        <Route path="/materia/:id/nombres" element={<EscribirListado />} />
        <Route path="/materia/:id/grupos" element={<Listado />} />
        <Route path="/materia/:id/equipos" element={<Equipos />} />
        <Route path="/materia/:id/rubrica-ia" element={<RubricaIA />} />
        <Route path="/actividad/:id/criterios" element={<Criterios />} />
        <Route path="/evaluar/:actividadId/alumno/:alumnoId" element={<EvaluarAlumno />} />
        <Route path="/evaluar/:actividadId/equipo/:equipoId" element={<EvaluarEquipo />} />
      </Route>
      {/* Add your page Route elements here */}
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ScrollToTop />
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App