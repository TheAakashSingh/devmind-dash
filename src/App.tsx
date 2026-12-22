import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import AdminApp from './admin/AdminApp';
import { useAuth } from './hooks/useAuth';
import Layout from './components/Layout';
import Login from './pages/Login';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import Editor from './pages/Editor';
import Settings from './pages/Settings';
import Connect from './pages/Connect';
import Voice from './pages/Voice';
import Billing from './pages/Billing';
import AiStudio from './pages/AiStudio';

export default function App() {
  const { token } = useAuth();
  const loc = useLocation();

  if (!token) {
    return (
      <Routes>
        <Route path="/"      element={<Landing />} />
        <Route path="/home"  element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/connect" element={<Navigate to={`/login?next=${encodeURIComponent('/connect' + window.location.search)}`} replace />} />
        <Route path="/billing" element={<Navigate to={`/login?next=${encodeURIComponent('/billing' + window.location.search)}`} replace />} />
        <Route path="/voice" element={<Navigate to={`/login?next=${encodeURIComponent('/voice')}`} replace />} />
        <Route path="*"      element={<Navigate to="/" replace />} />
      </Routes>
    );
  }

  if (loc.pathname.startsWith('/admin')) return <Routes><Route path="/admin/*" element={<AdminApp />} /></Routes>;
  if (loc.pathname === '/home') return <Landing />;
  if (loc.pathname === '/connect') return <Connect />;

  return (
    <Layout>
      <Routes>
        <Route path="/"        element={<Dashboard />} />
        <Route path="/editor"   element={<Editor />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/agent"    element={<AiStudio />} />
        <Route path="/api-key"  element={<Navigate to="/settings" replace />} />
        <Route path="/login"    element={<Navigate to="/" replace />} />
        <Route path="/billing" element={<Billing />}   />
        <Route path="/voice" element={<Voice />} />
        <Route path="/ai-studio" element={<Navigate to="/agent" replace />} />
        <Route path="*"        element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}
