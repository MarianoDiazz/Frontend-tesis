import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Layout, { SoloRoles } from './components/Layout';
import Inicio from './pages/Inicio';
import Login from './pages/auth/Login';
import OlvideClave from './pages/auth/OlvideClave';
import ResetClave from './pages/auth/ResetClave';
import Dashboard from './pages/Dashboard';
import Pacientes from './pages/Pacientes';
import PacienteDetalle from './pages/PacienteDetalle';
import Turnos from './pages/Turnos';
import MiAgenda from './pages/MiAgenda';
import Medicos from './pages/Medicos';
import Horarios from './pages/Horarios';
import Catalogo, { ESPECIALIDADES, OBRAS_SOCIALES } from './pages/Catalogo';
import Reportes from './pages/Reportes';
import Usuarios from './pages/Usuarios';
import Auditoria from './pages/Auditoria';
import Perfil from './pages/Perfil';

// Rutas de la app. Las de adentro de <Layout> exigen sesión; SoloRoles filtra por rol.
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/inicio" element={<Inicio />} />
            <Route path="/login" element={<Login />} />
            <Route path="/olvide-clave" element={<OlvideClave />} />
            <Route path="/reset-password" element={<ResetClave />} />

            <Route element={<Layout />}>
              <Route index element={<Dashboard />} />
              <Route path="pacientes" element={<Pacientes />} />
              <Route path="pacientes/:id" element={<PacienteDetalle />} />
              <Route path="turnos" element={<SoloRoles roles={['ADMIN', 'RECEPCIONISTA']}><Turnos /></SoloRoles>} />
              <Route path="mi-agenda" element={<SoloRoles roles={['MEDICO']}><MiAgenda /></SoloRoles>} />
              <Route path="medicos" element={<SoloRoles roles={['ADMIN', 'RECEPCIONISTA']}><Medicos /></SoloRoles>} />
              <Route path="horarios" element={<Horarios />} />
              <Route path="obras-sociales" element={<SoloRoles roles={['ADMIN']}><Catalogo key="os" config={OBRAS_SOCIALES} /></SoloRoles>} />
              <Route path="especialidades" element={<SoloRoles roles={['ADMIN']}><Catalogo key="esp" config={ESPECIALIDADES} /></SoloRoles>} />
              <Route path="reportes" element={<Reportes />} />
              <Route path="usuarios" element={<SoloRoles roles={['ADMIN']}><Usuarios /></SoloRoles>} />
              <Route path="auditoria" element={<SoloRoles roles={['ADMIN']}><Auditoria /></SoloRoles>} />
              <Route path="perfil" element={<Perfil />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
