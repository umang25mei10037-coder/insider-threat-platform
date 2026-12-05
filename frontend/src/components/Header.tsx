import { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Menu,
  Bell,
  LogOut,
  Search,
  Shield,
  AlertTriangle,
  User,
  CheckCircle,
  X,
  ChevronDown,
  Activity,
  Brain,
  ShieldCheck,
  Settings,
  Palette,
  Check,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTelemetry } from '../contexts/TelemetryContext';
import { useThemeTemplate, COLOR_TEMPLATES } from '../contexts/ThemeContext';
import api from '../api/client';
import { getDisplayName, resolveUsernameFromId, type DirectoryUser } from '../utils/userDirectory';
import './Header.css';

interface HeaderProps {
  onMenuClick: () => void;
  title: string;
}

interface SearchResult {
  type: 'user' | 'alert' | 'page';
  title: string;
  subtitle: string;
  link: string;
  badge?: string;
  badgeType?: 'critical' | 'high' | 'medium' | 'low' | 'info';
}

const QUICK_PAGES: SearchResult[] = [
  { type: 'page', title: 'Overview Dashboard', subtitle: 'SOC Command Center & KPIs', link: '/dashboard', badge: 'VIEW', badgeType: 'info' },
  { type: 'page', title: 'Employees Directory', subtitle: 'Monitored staff & risk profiles', link: '/users', badge: 'VIEW', badgeType: 'info' },
  { type: 'page', title: 'Behaviour Analytics', subtitle: 'UBA baselines & Isolation Forest ML', link: '/detection', badge: 'UBA', badgeType: 'info' },
  { type: 'page', title: 'Risk Assessment', subtitle: 'Organizational risk posture & reports', link: '/reports', badge: 'RISK', badgeType: 'info' },
  { type: 'page', title: 'Security Alerts', subtitle: 'Triage & resolve active incidents', link: '/alerts', badge: 'ALERTS', badgeType: 'info' },
  { type: 'page', title: 'Activity Monitoring', subtitle: 'Chronological telemetry audit log', link: '/activity', badge: 'LOG', badgeType: 'info' },
  { type: 'page', title: 'Threat Simulation', subtitle: '6-stage insider threat demo', link: '/simulation', badge: 'DEMO', badgeType: 'medium' },
  { type: 'page', title: 'Settings & System', subtitle: 'Platform architecture & specs', link: '/about', badge: 'SYS', badgeType: 'info' },
];

export default function Header({ onMenuClick, title }: HeaderProps) {
  const { username, userType, logout } = useAuth();
  const { template, setTemplate } = useThemeTemplate();
  const {
    wsConnected,
    recentAlerts,
    unreadAlertsCount,
    clearUnreadAlerts,
    operatingMode,
    setOperatingMode,
  } = useTelemetry();

  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();

  const [users, setUsers] = useState<DirectoryUser[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  const [showNotifications, setShowNotifications] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const [showUserMenu, setShowUserMenu] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const themeMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.get('/users/')
      .then((res) => {
        if (Array.isArray(res.data)) setUsers(res.data);
      })
      .catch(() => {});

    api.get('/alerts/')
      .then((res) => {
        if (Array.isArray(res.data)) setAlerts(res.data.slice(0, 15));
      })
      .catch(() => {});
  }, []);

  const searchResults = useMemo<SearchResult[]>(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return [];

    const userResults: SearchResult[] = users
      .filter((u) => {
        const display = getDisplayName(u.username).toLowerCase();
        return (
          u.username.toLowerCase().includes(q) ||
          display.includes(q) ||
          (u.department || '').toLowerCase().includes(q) ||
          (u.email || '').toLowerCase().includes(q)
        );
      })
      .slice(0, 5)
      .map((u) => ({
        type: 'user',
        title: `${u.username} — ${getDisplayName(u.username)}`,
        subtitle: `${u.department || 'Enterprise'} · ${u.role || 'Staff'}`,
        link: `/users/${u.username}`,
        badge: u.is_admin ? 'ADMIN' : 'PROFILE',
        badgeType: 'info',
      }));

    const alertResults: SearchResult[] = alerts
      .filter((a) => {
        const code = resolveUsernameFromId(a.user_id, users, a.description).toLowerCase();
        return (
          code.includes(q) ||
          (a.description || '').toLowerCase().includes(q) ||
          (a.severity || '').toLowerCase().includes(q)
        );
      })
      .slice(0, 4)
      .map((a) => {
        const code = resolveUsernameFromId(a.user_id, users, a.description);
        const sev = (a.severity || 'HIGH').toLowerCase();
        return {
          type: 'alert',
          title: `${code} · ${a.description || 'Security Alert'}`,
          subtitle: `Risk Score: ${a.risk_score}/100 · ${a.is_reviewed ? 'Reviewed' : 'Open'}`,
          link: `/alerts`,
          badge: (a.severity || 'HIGH').toUpperCase(),
          badgeType:
            sev === 'critical' ? 'critical' : sev === 'high' ? 'high' : sev === 'medium' ? 'medium' : 'low',
        };
      });

    const pageResults = QUICK_PAGES.filter(
      (p) => p.title.toLowerCase().includes(q) || p.subtitle.toLowerCase().includes(q)
    ).slice(0, 4);

    return [...userResults, ...alertResults, ...pageResults].slice(0, 10);
  }, [searchQuery, users, alerts]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
      if (themeMenuRef.current && !themeMenuRef.current.contains(e.target as Node)) {
        setShowThemeMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectResult = (link: string) => {
    setSearchQuery('');
    setSearchFocused(false);
    navigate(link);
  };

  const dropdownMotion = shouldReduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 6, scale: 0.98 },
        animate: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, y: 4, scale: 0.98 },
        transition: { duration: 0.15 },
      };

  return (
    <header className="header">
      <div className="header__left">
        <button
          type="button"
          className="header__menu"
          onClick={onMenuClick}
          aria-label="Toggle navigation menu"
        >
          <Menu size={20} />
        </button>
        <div className="header__title-wrap">
          <div className="breadcrumb">
            <Link to="/dashboard">Sentinel</Link>
            <span className="breadcrumb-separator">/</span>
            <span className="breadcrumb-current">{title}</span>
          </div>
          <h2 className="header__title">{title}</h2>
        </div>
      </div>

      {/* Global Search */}
      <div className="header__search" ref={searchRef}>
        <div className="header__search-bar">
          <Search size={14} className="header__search-icon" />
          <input
            type="text"
            placeholder="Search employees, alerts, or modules..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            className="header__search-input"
            aria-label="Global search"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="header__search-clear"
              aria-label="Clear search"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <AnimatePresence>
          {searchFocused && searchQuery.trim().length > 0 && (
            <motion.div className="header__search-results" {...dropdownMotion}>
              <div className="header__search-results-header">
                Matches ({searchResults.length})
              </div>
              {searchResults.length === 0 ? (
                <div className="header__search-empty">
                  No employees, alerts, or views match &ldquo;{searchQuery}&rdquo;.
                </div>
              ) : (
                searchResults.map((res, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="header__search-item"
                    onClick={() => handleSelectResult(res.link)}
                  >
                    <div className="header__search-item-icon">
                      {res.type === 'user' && <User size={14} style={{ color: '#2563EB' }} />}
                      {res.type === 'alert' && <AlertTriangle size={14} style={{ color: '#DC2626' }} />}
                      {res.type === 'page' && <Activity size={14} style={{ color: '#0284C7' }} />}
                    </div>
                    <div className="header__search-item-info">
                      <div className="header__search-item-title">{res.title}</div>
                      <div className="header__search-item-sub">{res.subtitle}</div>
                    </div>
                    {res.badge && (
                      <span className={`badge badge-${res.badgeType || 'info'}`}>{res.badge}</span>
                    )}
                  </button>
                ))
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="header__right">
        {/* Mode Switcher */}
        <div className="header__mode-pill" role="group" aria-label="Operating mode">
          <button
            type="button"
            className={`header__mode-btn ${operatingMode === 'LIVE' ? 'header__mode-btn--active' : ''}`}
            onClick={() => {
              setOperatingMode('LIVE');
              if (window.location.pathname === '/simulation') navigate('/dashboard');
            }}
          >
            LIVE
          </button>
          <button
            type="button"
            className={`header__mode-btn ${operatingMode === 'SIMULATION' ? 'header__mode-btn--active' : ''}`}
            onClick={() => {
              setOperatingMode('SIMULATION');
              navigate('/simulation');
            }}
          >
            SIM
          </button>
        </div>

        {/* WebSocket Status */}
        <div
          className={`header__status ${wsConnected ? 'header__status--live' : 'header__status--offline'}`}
          title={wsConnected ? 'WebSocket telemetry stream active' : 'WebSocket telemetry reconnecting'}
        >
          <span className={`header__status-dot ${wsConnected ? 'pulse-live' : ''}`} />
          <span className="header__status-text">{wsConnected ? 'Live' : 'Offline'}</span>
        </div>

        {/* Colour Template Switcher */}
        <div className="header__notif-wrap" ref={themeMenuRef}>
          <button
            type="button"
            className="header__theme-btn"
            onClick={() => setShowThemeMenu((v) => !v)}
            aria-label="Switch colour template"
            title="Switch Colour Template"
          >
            <Palette size={15} />
            <span className="header__theme-label">Theme</span>
          </button>

          <AnimatePresence>
            {showThemeMenu && (
              <motion.div className="header__dropdown header__theme-dropdown" {...dropdownMotion}>
                <div className="header__dropdown-header">
                  <div>
                    <h4>Colour Templates</h4>
                    <p>Switch interface palette</p>
                  </div>
                </div>
                <div className="header__theme-list">
                  {COLOR_TEMPLATES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`header__theme-item ${template === t.id ? 'active' : ''}`}
                      onClick={() => {
                        setTemplate(t.id);
                        setShowThemeMenu(false);
                      }}
                    >
                      <div className="header__theme-swatches">
                        <span style={{ background: t.sidebar }} />
                        <span style={{ background: t.primary }} />
                        <span style={{ background: t.secondary }} />
                      </div>
                      <div className="header__theme-info">
                        <strong>{t.name}</strong>
                        <span>{t.description}</span>
                      </div>
                      {template === t.id && <Check size={14} className="text-primary" />}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Notifications */}
        <div className="header__notif-wrap" ref={notifRef}>
          <button
            type="button"
            className="header__icon-btn"
            onClick={() => {
              setShowNotifications(!showNotifications);
              if (!showNotifications) clearUnreadAlerts();
            }}
            aria-label="Security notifications"
          >
            <Bell size={17} />
            {unreadAlertsCount > 0 && (
              <span className="header__icon-badge">{unreadAlertsCount > 9 ? '9+' : unreadAlertsCount}</span>
            )}
          </button>

          <AnimatePresence>
            {showNotifications && (
              <motion.div className="header__dropdown header__notif-panel" {...dropdownMotion}>
                <div className="header__dropdown-header">
                  <div>
                    <h4>Security Notifications</h4>
                    <p>Recent alert escalations</p>
                  </div>
                  <Link
                    to="/alerts"
                    onClick={() => setShowNotifications(false)}
                    className="header__dropdown-link"
                  >
                    View All
                  </Link>
                </div>
                <div className="header__notif-list">
                  {recentAlerts.slice(0, 5).map((al) => (
                    <button
                      key={al.id}
                      type="button"
                      className="header__notif-item"
                      onClick={() => {
                        setShowNotifications(false);
                        navigate(`/users/${al.user_id}`);
                      }}
                    >
                      <div className="header__notif-item-top">
                        <strong>{al.user_id}</strong>
                        <span className={`badge badge-${al.severity.toLowerCase()}`}>
                          {al.severity} · {al.risk_score}
                        </span>
                      </div>
                      <p className="header__notif-item-desc">{al.description}</p>
                      <span className="header__notif-item-time">
                        {new Date(al.timestamp).toLocaleTimeString()}
                      </span>
                    </button>
                  ))}
                  {recentAlerts.length === 0 && (
                    <div className="empty-state" style={{ padding: '24px 16px' }}>
                      <CheckCircle size={20} style={{ color: 'var(--success)', marginBottom: 6 }} />
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        No active incidents
                      </span>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* User Menu */}
        <div className="header__user-wrap" ref={userMenuRef}>
          <button
            type="button"
            className="header__user-btn"
            onClick={() => setShowUserMenu(!showUserMenu)}
            aria-label="Account menu"
          >
            <div className="header__avatar">{(username || 'A')[0].toUpperCase()}</div>
            <span className="header__username">{username || 'admin'}</span>
            <ChevronDown size={13} style={{ color: 'var(--text-muted)' }} />
          </button>

          <AnimatePresence>
            {showUserMenu && (
              <motion.div className="header__dropdown header__user-dropdown" {...dropdownMotion}>
                <div className="header__user-dropdown-head">
                  <strong>{username || 'admin'}</strong>
                  <span>{userType === 'ROLE_ADMIN' ? 'SOC Administrator' : 'SOC Analyst'}</span>
                </div>
                <div className="header__dropdown-divider" />
                <Link
                  to="/detection"
                  className="header__dropdown-item"
                  onClick={() => setShowUserMenu(false)}
                >
                  <Brain size={14} />
                  <span>Behaviour Analytics</span>
                </Link>
                <Link
                  to="/reports"
                  className="header__dropdown-item"
                  onClick={() => setShowUserMenu(false)}
                >
                  <ShieldCheck size={14} />
                  <span>Risk Assessment</span>
                </Link>
                <Link
                  to="/about"
                  className="header__dropdown-item"
                  onClick={() => setShowUserMenu(false)}
                >
                  <Settings size={14} />
                  <span>Settings & System</span>
                </Link>
                <Link
                  to="/portal"
                  className="header__dropdown-item"
                  onClick={() => setShowUserMenu(false)}
                >
                  <Shield size={14} />
                  <span>Employee Portal</span>
                </Link>
                <div className="header__dropdown-divider" />
                <button
                  type="button"
                  className="header__dropdown-item header__dropdown-item--danger"
                  onClick={() => {
                    setShowUserMenu(false);
                    logout();
                    navigate('/login');
                  }}
                >
                  <LogOut size={14} />
                  <span>Sign Out</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
