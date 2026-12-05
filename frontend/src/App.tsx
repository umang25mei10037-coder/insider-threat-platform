import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { TelemetryProvider } from './contexts/TelemetryContext';
import { ThemeProvider } from './contexts/ThemeContext';

// SOC Components & Pages
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import LoginPage from './pages/Login';
import DashboardPage from './pages/Dashboard';
import UsersPage from './pages/Users';
import UserDetailPage from './pages/UserDetail';
import AlertsPage from './pages/Alerts';
import ActivityPage from './pages/Activity';
import DetectionPage from './pages/Detection';
import SimulationPage from './pages/Simulation';
import ReportsPage from './pages/Reports';
import AboutPage from './pages/About';
import EmployeePortalPage from './pages/EmployeePortal';

// Employee Portal Components & Pages
import EmployeeLayout from './layouts/EmployeeLayout';
import EmployeeLoginPage from './pages/EmployeeLogin';
import EmployeeDashboardPage from './pages/EmployeeDashboard';
import EmployeeDocumentsPage from './pages/EmployeeDocuments';
import EmployeeResourcesPage from './pages/EmployeeResources';
import EmployeeActivityPage from './pages/EmployeeActivity';
import EmployeeProfilePage from './pages/EmployeeProfile';

import './App.css';

// Guard for SOC routes: Only ADMIN & SOC ANALYST permitted.
// If an employee accesses a SOC route, redirect them to /employee.
function SOCRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isEmployee } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (isEmployee) return <Navigate to="/employee" replace />;
  return <>{children}</>;
}

// Guard for Employee routes: Authenticated users only.
// If not authenticated, redirect to /employee/login.
function EmployeeRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/employee/login" replace />;
  return <>{children}</>;
}

// Map path to page title for SOC header
const SOC_TITLES: Record<string, string> = {
  '/dashboard': 'Overview',
  '/users': 'Employees',
  '/detection': 'Behaviour Analytics',
  '/reports': 'Risk Assessment',
  '/alerts': 'Security Alerts',
  '/activity': 'Activity Monitoring',
  '/simulation': 'Threat Simulation',
  '/about': 'Settings & System',
  '/portal': 'Employee Demonstration Portal',
};

function SOCLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    return localStorage.getItem('sentinel_sidebar_collapsed') === 'true';
  });
  const location = useLocation();
  const title =
    SOC_TITLES[location.pathname] ||
    (location.pathname.startsWith('/users/') ? 'Employee Profile' : undefined) ||
    Object.entries(SOC_TITLES).find(([k]) => location.pathname.startsWith(k))?.[1] ||
    'Sentinel UBA';

  const toggleCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('sentinel_sidebar_collapsed', String(next));
      return next;
    });
  };

  return (
    <div className={`app-layout ${sidebarCollapsed ? 'app-layout--collapsed' : ''}`}>
      <Sidebar
        isOpen={sidebarOpen}
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleCollapse}
        onClose={() => setSidebarOpen(false)}
      />
      <div className="app-main">
        <Header onMenuClick={() => setSidebarOpen(true)} title={title} />
        <main className="app-content">
          <Routes>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/users" element={<UsersPage />} />
            <Route path="/users/:userId" element={<UserDetailPage />} />
            <Route path="/alerts" element={<AlertsPage />} />
            <Route path="/activity" element={<ActivityPage />} />
            <Route path="/detection" element={<DetectionPage />} />
            <Route path="/simulation" element={<SimulationPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/portal" element={<EmployeePortalPage />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function RootRedirect() {
  const { isAuthenticated, isEmployee } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (isEmployee) return <Navigate to="/employee" replace />;
  return <Navigate to="/dashboard" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <TelemetryProvider>
          <Routes>
            {/* 1. Authentication Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/employee/login" element={<EmployeeLoginPage />} />

            {/* 2. Employee Portal Routes (Separate corporate light theme) */}
            <Route
              path="/employee"
              element={
                <EmployeeRoute>
                  <EmployeeLayout />
                </EmployeeRoute>
              }
            >
              <Route index element={<EmployeeDashboardPage />} />
              <Route path="dashboard" element={<Navigate to="/employee" replace />} />
              <Route path="documents" element={<EmployeeDocumentsPage />} />
              <Route path="resources" element={<EmployeeResourcesPage />} />
              <Route path="activity" element={<EmployeeActivityPage />} />
              <Route path="profile" element={<EmployeeProfilePage />} />
            </Route>

            {/* 3. SOC System Routes (Dark cybersecurity theme) */}
            <Route
              path="/*"
              element={
                <SOCRoute>
                  <SOCLayout />
                </SOCRoute>
              }
            />

            {/* 4. Root fallback */}
            <Route path="/" element={<RootRedirect />} />
          </Routes>
          </TelemetryProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
