import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  LayoutDashboard,
  Users,
  AlertTriangle,
  Activity,
  Brain,
  Play,
  Shield,
  X,
  ShieldCheck,
  Settings,
  LogOut,
  Server,
  Radio,
  Database,
  Cpu,
  RefreshCw,
  HelpCircle,
  Laptop,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTelemetry } from '../contexts/TelemetryContext';
import './Sidebar.css';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  badge?: string;
}

const sections: { title: string; items: NavItem[] }[] = [
  {
    title: 'MONITORING',
    items: [
      { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
      { to: '/users', label: 'Employees', icon: Users },
      { to: '/alerts', label: 'Security Alerts', icon: AlertTriangle },
      { to: '/activity', label: 'Activity Monitoring', icon: Activity },
    ],
  },
  {
    title: 'INTELLIGENCE',
    items: [
      { to: '/detection', label: 'Behaviour Analytics', icon: Brain },
      { to: '/reports', label: 'Risk Assessment', icon: ShieldCheck },
      { to: '/simulation', label: 'Threat Simulation', icon: Play, badge: 'DEMO' },
    ],
  },
  {
    title: 'SYSTEM',
    items: [
      { to: '/about', label: 'Settings', icon: Settings },
      { to: '/portal', label: 'Employee Portal', icon: Laptop, badge: 'PORTAL' },
    ],
  },
];

interface SidebarProps {
  isOpen: boolean;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onClose: () => void;
}

export default function Sidebar({
  isOpen,
  collapsed,
  onToggleCollapse,
  onClose,
}: SidebarProps) {
  const { username, userType, logout } = useAuth();
  const { systemHealth, refreshHealth, wsConnected, unreadAlertsCount } = useTelemetry();
  const [showHealthModal, setShowHealthModal] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshHealth();
    setTimeout(() => setRefreshing(false), 450);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isAllHealthy =
    systemHealth.apiStatus === 'Operational' &&
    wsConnected &&
    systemHealth.databaseStatus === 'Healthy';

  return (
    <>
      {/* Mobile overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            className="sidebar-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
            onClick={onClose}
          />
        )}
      </AnimatePresence>

      <aside
        className={`sidebar ${isOpen ? 'sidebar--open' : ''} ${collapsed ? 'sidebar--collapsed' : ''}`}
      >
        {/* Brand & Collapse Toggle */}
        <div className="sidebar__brand">
          <div className="sidebar__logo-box" title="Sentinel UBA">
            <Shield size={18} />
          </div>
          {!collapsed && (
            <div className="sidebar__brand-text">
              <span className="sidebar__title">Sentinel UBA</span>
              <span className="sidebar__subtitle">Security Operations</span>
            </div>
          )}
          <button
            type="button"
            className="sidebar__collapse-btn"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
          <button
            type="button"
            className="sidebar__close"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="sidebar__nav" aria-label="Primary SOC Navigation">
          {sections.map((section) => (
            <div key={section.title} className="sidebar__section">
              {!collapsed && (
                <div className="sidebar__section-title">{section.title}</div>
              )}
              {section.items.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  title={collapsed ? link.label : undefined}
                  className={({ isActive }) =>
                    `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`
                  }
                  onClick={onClose}
                >
                  <link.icon size={17} className="sidebar__link-icon" />
                  {!collapsed && <span className="sidebar__link-label">{link.label}</span>}
                  {!collapsed && link.to === '/alerts' && unreadAlertsCount > 0 && (
                    <span className="sidebar__alert-pill">{unreadAlertsCount}</span>
                  )}
                  {!collapsed && link.badge && (
                    <span className="sidebar__badge-pill">{link.badge}</span>
                  )}
                </NavLink>
              ))}
            </div>
          ))}

          {/* Quick Diagnostics trigger */}
          <div className="sidebar__section">
            {!collapsed && <div className="sidebar__section-title">DIAGNOSTICS</div>}
            <button
              type="button"
              title={collapsed ? 'System Health' : undefined}
              className="sidebar__link sidebar__diag-btn"
              onClick={() => setShowHealthModal(true)}
            >
              <HelpCircle size={17} className="sidebar__link-icon" />
              {!collapsed && <span className="sidebar__link-label">System Health</span>}
              {!collapsed && (
                <span className={`sidebar__health-pill ${isAllHealthy ? 'ok' : 'warn'}`}>
                  {isAllHealthy ? 'OK' : 'CHECK'}
                </span>
              )}
            </button>
          </div>
        </nav>

        {/* User profile & Logout at bottom */}
        <div className="sidebar__footer">
          <div className="sidebar__user">
            <div className="sidebar__user-avatar" title={username || 'SOC Analyst'}>
              {(username || 'OP').substring(0, 2).toUpperCase()}
            </div>
            {!collapsed && (
              <div className="sidebar__user-info">
                <span className="sidebar__user-name">{username || 'SOC Analyst'}</span>
                <span className="sidebar__user-role">
                  {userType === 'ROLE_ADMIN' ? 'SOC Administrator' : 'SOC Analyst'}
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="sidebar__logout-btn"
              title="Sign Out of Console"
              aria-label="Logout"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      {/* System Health Diagnostics Modal */}
      <AnimatePresence>
        {showHealthModal && (
          <motion.div
            className="health-modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.16 }}
            onClick={() => setShowHealthModal(false)}
          >
            <motion.div
              className="health-modal"
              initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="health-modal__header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Server size={18} style={{ color: 'var(--primary)' }} />
                  <div>
                    <h3 style={{ fontSize: '1rem', margin: 0, color: 'var(--text-primary)' }}>
                      System Diagnostics
                    </h3>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      Real-time operational status
                    </span>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button
                    type="button"
                    onClick={handleRefresh}
                    disabled={refreshing}
                    className="btn btn-secondary btn-sm"
                  >
                    <RefreshCw size={12} className={refreshing ? 'spin' : ''} />
                    <span>{refreshing ? 'Checking...' : 'Refresh'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowHealthModal(false)}
                    className="sidebar__close"
                    style={{ display: 'flex' }}
                    aria-label="Close modal"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              <div className="health-modal__body">
                <div className="health-item-card">
                  <div className="health-item-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Server size={16} style={{ color: '#2563EB' }} />
                      <strong>FastAPI Backend</strong>
                    </div>
                    <span className={`badge ${systemHealth.apiStatus === 'Operational' ? 'badge-low' : 'badge-critical'}`}>
                      {systemHealth.apiStatus === 'Operational' ? 'OK' : 'OFFLINE'}
                    </span>
                  </div>
                  <p>
                    Status: <strong>{systemHealth.apiStatus}</strong> · Latency:{' '}
                    <strong>{systemHealth.apiLatencyMs}ms</strong>
                  </p>
                  <span className="health-meta">
                    Endpoint: <code>/api/v1/health</code>
                  </span>
                </div>

                <div className="health-item-card">
                  <div className="health-item-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Radio size={16} style={{ color: '#16A34A' }} />
                      <strong>WebSocket Channel</strong>
                    </div>
                    <span className={`badge ${wsConnected ? 'badge-low' : 'badge-medium'}`}>
                      {wsConnected ? 'ACTIVE' : 'RECONNECTING'}
                    </span>
                  </div>
                  <p>
                    Status: <strong>{wsConnected ? 'Connected' : 'Reconnecting'}</strong> · Listeners:{' '}
                    <strong>{systemHealth.activeWsClients}</strong>
                  </p>
                  <span className="health-meta">
                    Route: <code>/ws/telemetry</code>
                  </span>
                </div>

                <div className="health-item-card">
                  <div className="health-item-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Database size={16} style={{ color: '#D97706' }} />
                      <strong>SQLite Database</strong>
                    </div>
                    <span className={`badge ${systemHealth.databaseStatus === 'Healthy' ? 'badge-low' : 'badge-critical'}`}>
                      {systemHealth.databaseStatus.toUpperCase()}
                    </span>
                  </div>
                  <p>
                    Status: <strong>{systemHealth.databaseStatus}</strong>
                  </p>
                  <span className="health-meta">
                    Path: <code>sqlite:///./data/app.db</code>
                  </span>
                </div>

                <div className="health-item-card">
                  <div className="health-item-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Cpu size={16} style={{ color: '#2563EB' }} />
                      <strong>Isolation Forest ML Engine</strong>
                    </div>
                    <span className="badge badge-low">TRAINED</span>
                  </div>
                  <p>
                    Status: <strong>{systemHealth.mlEngineStatus}</strong> · Behavioral feature vectors
                  </p>
                  <span className="health-meta">
                    Model: <code>backend/models/isolation_forest.joblib</code>
                  </span>
                </div>
              </div>

              <div className="health-modal__footer">
                <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  Last checked: {systemHealth.lastChecked}
                </span>
                <button
                  type="button"
                  onClick={() => setShowHealthModal(false)}
                  className="btn btn-primary btn-sm"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
