import { Routes, Route, Navigate } from 'react-router-dom';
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
import Admin from './pages/Admin';
import AiStudio from './pages/AiStudio';
import AdminOverview from './pages/admin/AdminOverview';
import AdminUsers from './pages/admin/AdminUsers';
import AdminActivity from './pages/admin/AdminActivity';
import AdminSecurity from './pages/admin/AdminSecurity';
import AdminPayments from './pages/admin/AdminPayments';
import AdminRevenue from './pages/admin/AdminRevenue';
import AdminObservability from './pages/admin/AdminObservability';
import AdminMemory from './pages/admin/AdminMemory';

export default function App() {
  const { token } = useAuth();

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

  if (window.location.pathname === '/home') return <Landing />;
  if (window.location.pathname === '/connect') return <Connect />;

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
        <Route path="/admin" element={<Admin />}>
          <Route index element={<Navigate to="/admin/overview" replace />} />
          <Route path="overview" element={<AdminOverview />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="activity" element={<AdminActivity />} />
          <Route path="security" element={<AdminSecurity />} />
          <Route path="payments" element={<AdminPayments />} />
          <Route path="revenue" element={<AdminRevenue />} />
          <Route path="observability" element={<AdminObservability />} />
          <Route path="memory" element={<AdminMemory />} />
          <Route path="*" element={<Navigate to="/admin/overview" replace />} />
        </Route>
        <Route path="*"        element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}
