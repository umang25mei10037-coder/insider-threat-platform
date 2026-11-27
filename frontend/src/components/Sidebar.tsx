import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard,
  Users,
  AlertTriangle,
  Activity,
  Brain,
  Play,
  Shield,
  X,
  FileText,
  Info,
  LogOut,
  Server,
  Radio,
  Database,
  Cpu,
  RefreshCw,
  HelpCircle,
  Laptop
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTelemetry } from '../contexts/TelemetryContext';
import './Sidebar.css';

interface NavItem {
  to: string;
  label: string;
  icon: any;
  badge?: string;
}

const sections: { title: string; items: NavItem[] }[] = [
  {
    title: 'COMMAND CENTER',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/users', label: 'Users', icon: Users },
      { to: '/alerts', label: 'Alerts', icon: AlertTriangle },
      { to: '/activity', label: 'Activity', icon: Activity },
    ],
  },
  {
    title: 'ANALYSIS',
    items: [
      { to: '/detection', label: 'Detection', icon: Brain },
      { to: '/simulation', label: 'Simulation', icon: Play, badge: 'DEMO' },
      { to: '/reports', label: 'Reports', icon: FileText },
    ],
  },
  {
    title: 'SYSTEM',
    items: [
      { to: '/about', label: 'About & Setup', icon: Info },
      { to: '/portal', label: 'Employee Portal', icon: Laptop, badge: 'LINK' },
    ],
  },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { username, userType, logout } = useAuth();
  const { systemHealth, refreshHealth, wsConnected } = useTelemetry();
  const [showHealthModal, setShowHealthModal] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const navigate = useNavigate();

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshHealth();
    setTimeout(() => setRefreshing(false), 500);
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
            onClick={onClose}
          />
        )}
      </AnimatePresence>

      <aside className={`sidebar ${isOpen ? 'sidebar--open' : ''}`}>
        {/* Brand */}
        <div className="sidebar__brand">
          <div className="sidebar__logo-box">
            <Shield size={18} />
          </div>
          <div className="sidebar__brand-text">
            <span className="sidebar__title">SENTINEL UBA</span>
            <span className="sidebar__subtitle">Security Operations</span>
          </div>
          <button className="sidebar__close" onClick={onClose} aria-label="Close sidebar">
            <X size={18} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="sidebar__nav">
          {sections.map((section) => (
            <div key={section.title} className="sidebar__section">
              <div className="sidebar__section-title">{section.title}</div>
              {section.items.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) =>
                    `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`
                  }
                  onClick={onClose}
                >
                  <link.icon size={16} className="sidebar__link-icon" />
                  <span>{link.label}</span>
                  {link.badge && (
                    <span className="sidebar__badge-pill">{link.badge}</span>
                  )}
                </NavLink>
              ))}
            </div>
          ))}

          {/* Quick Diagnostics trigger */}
          <div className="sidebar__section">
            <div className="sidebar__section-title">DIAGNOSTICS</div>
            <button
              type="button"
              className="sidebar__link sidebar__diag-btn"
              onClick={() => setShowHealthModal(true)}
            >
              <HelpCircle size={16} className="sidebar__link-icon" />
              <span>System Health</span>
              <span className={`sidebar__health-pill ${isAllHealthy ? 'ok' : 'warn'}`}>
                {isAllHealthy ? 'OK' : 'CHECK'}
              </span>
            </button>
          </div>
        </nav>

        {/* User profile & Logout at bottom */}
        <div className="sidebar__footer">
          <div className="sidebar__user">
            <div className="sidebar__user-avatar">
              {(username || 'OP').substring(0, 2).toUpperCase()}
            </div>
            <div className="sidebar__user-info">
              <span className="sidebar__user-name">{username || 'SOC Analyst'}</span>
              <span className="sidebar__user-role">{userType === 'ROLE_ADMIN' ? 'SOC Administrator' : 'SOC Analyst'}</span>
            </div>
            <button
              onClick={handleLogout}
              className="sidebar__logout-btn"
              title="Sign Out of Console"
              aria-label="Logout"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* System Health Diagnostics Modal */}
      {showHealthModal && (
        <div className="health-modal-overlay" onClick={() => setShowHealthModal(false)}>
          <div className="health-modal" onClick={(e) => e.stopPropagation()}>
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
                  onClick={handleRefresh}
                  disabled={refreshing}
                  className="btn btn-secondary btn-sm"
                >
                  <RefreshCw size={12} className={refreshing ? 'spin' : ''} />
                  <span>{refreshing ? 'Checking...' : 'Refresh'}</span>
                </button>
                <button onClick={() => setShowHealthModal(false)} className="sidebar__close" style={{ display: 'flex' }}>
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
                  <span className="badge badge-low">OK</span>
                </div>
                <p>Status: <strong>{systemHealth.apiStatus}</strong> · Latency: <strong>{systemHealth.apiLatencyMs}ms</strong></p>
                <span className="health-meta">Endpoint: <code>http://127.0.0.1:8000/api/v1</code></span>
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
                <p>Status: <strong>{wsConnected ? 'Connected' : 'Reconnecting'}</strong> · Listeners: <strong>{systemHealth.activeWsClients}</strong></p>
                <span className="health-meta">Route: <code>ws://localhost:8000/ws/telemetry</code></span>
              </div>

              <div className="health-item-card">
                <div className="health-item-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Database size={16} style={{ color: '#D97706' }} />
                    <strong>SQLite Database</strong>
                  </div>
                  <span className="badge badge-low">OPERATIONAL</span>
                </div>
                <p>Status: <strong>{systemHealth.databaseStatus}</strong></p>
                <span className="health-meta">Path: <code>sqlite:///./data/app.db</code></span>
              </div>

              <div className="health-item-card">
                <div className="health-item-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Cpu size={16} style={{ color: '#2563EB' }} />
                    <strong>Isolation Forest ML Engine</strong>
                  </div>
                  <span className="badge badge-low">TRAINED</span>
                </div>
                <p>Status: <strong>{systemHealth.mlEngineStatus}</strong> · 6 behavioral feature vectors</p>
                <span className="health-meta">Model: <code>backend/models/isolation_forest.joblib</code></span>
              </div>
            </div>

            <div className="health-modal__footer">
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                Last checked: {systemHealth.lastChecked}
              </span>
              <button onClick={() => setShowHealthModal(false)} className="btn btn-primary btn-sm">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
