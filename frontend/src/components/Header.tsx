import { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Menu, Bell, LogOut, Search, Shield, AlertTriangle,
  User, FileText, CheckCircle, X, ChevronDown, Activity
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTelemetry } from '../contexts/TelemetryContext';
import './Header.css';

interface HeaderProps {
  onMenuClick: () => void;
  title: string;
}

interface SearchResult {
  type: 'user' | 'alert' | 'event' | 'resource';
  title: string;
  subtitle: string;
  link: string;
  badge?: string;
  badgeType?: 'critical' | 'high' | 'medium' | 'low' | 'info';
}

export default function Header({ onMenuClick, title }: HeaderProps) {
  const { username, logout } = useAuth();
  const {
    wsConnected,
    recentAlerts,
    unreadAlertsCount,
    clearUnreadAlerts,
    operatingMode,
    setOperatingMode,
  } = useTelemetry();

  const navigate = useNavigate();

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const searchRef = useRef<HTMLDivElement>(null);

  // Notifications state
  const [showNotifications, setShowNotifications] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  // User menu state
  const [showUserMenu, setShowUserMenu] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Global search items
  const knownItems: SearchResult[] = [
    { type: 'user', title: 'U102 (John Doe)', subtitle: 'Data & Analytics · Risk: 92 (Critical)', link: '/users/U102', badge: 'CRITICAL', badgeType: 'critical' },
    { type: 'user', title: 'U103 (Sarah Jenkins)', subtitle: 'Finance · Risk: 76 (High)', link: '/users/U103', badge: 'HIGH', badgeType: 'high' },
    { type: 'user', title: 'U105 (David Kim)', subtitle: 'DevOps · Risk: 54 (Medium)', link: '/users/U105', badge: 'MEDIUM', badgeType: 'medium' },
    { type: 'user', title: 'U101 (Alice Vance)', subtitle: 'Engineering · Risk: 28 (Low)', link: '/users/U101', badge: 'LOW', badgeType: 'low' },
    { type: 'user', title: 'U104 (Marcus Brody)', subtitle: 'HR · Risk: 42', link: '/users/U104', badge: 'MEDIUM', badgeType: 'medium' },
    { type: 'resource', title: 'Project_Zenith_Classified_Blueprints.docx', subtitle: 'Restricted — 128 MB', link: '/portal', badge: 'RESTRICTED', badgeType: 'critical' },
    { type: 'resource', title: 'Customer_Financial_Ledger_Q4.xlsx', subtitle: 'Confidential finance records', link: '/portal', badge: 'CONFIDENTIAL', badgeType: 'high' },
    { type: 'event', title: 'SENSITIVE_RESOURCE_ACCESS', subtitle: 'Telemetry classification event', link: '/activity', badge: 'EVENT', badgeType: 'info' },
    { type: 'event', title: 'USB_ACTIVITY', subtitle: 'Removable storage mount', link: '/activity', badge: 'EVENT', badgeType: 'high' },
    { type: 'event', title: 'DATA_EXPORT', subtitle: 'Bulk file egress', link: '/activity', badge: 'EVENT', badgeType: 'critical' },
    { type: 'alert', title: 'Critical Exfiltration — U102', subtitle: 'Risk: 92 · Multi-factor escalation', link: '/alerts', badge: 'ALERT', badgeType: 'critical' },
  ];

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const q = searchQuery.toLowerCase().trim();
    const matches = knownItems.filter((item) =>
      item.title.toLowerCase().includes(q) ||
      item.subtitle.toLowerCase().includes(q) ||
      item.type.toLowerCase().includes(q)
    );
    setSearchResults(matches);
  }, [searchQuery]);

  // Click outside listeners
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
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectResult = (link: string) => {
    setSearchQuery('');
    setSearchFocused(false);
    navigate(link);
  };

  return (
    <header className="header">
      <div className="header__left">
        <button className="header__menu" onClick={onMenuClick} aria-label="Toggle menu">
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
            placeholder="Search users, alerts, events..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            className="header__search-input"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="header__search-clear" aria-label="Clear search">
              <X size={12} />
            </button>
          )}
        </div>

        {searchFocused && searchResults.length > 0 && (
          <div className="header__search-results fade-in">
            <div className="header__search-results-header">
              Results ({searchResults.length})
            </div>
            {searchResults.map((res, idx) => (
              <div key={idx} className="header__search-item" onClick={() => handleSelectResult(res.link)}>
                <div className="header__search-item-icon">
                  {res.type === 'user' && <User size={14} />}
                  {res.type === 'alert' && <AlertTriangle size={14} style={{ color: '#EF4444' }} />}
                  {res.type === 'event' && <Activity size={14} style={{ color: '#3B82F6' }} />}
                  {res.type === 'resource' && <FileText size={14} style={{ color: '#F59E0B' }} />}
                </div>
                <div className="header__search-item-info">
                  <div className="header__search-item-title">{res.title}</div>
                  <div className="header__search-item-sub">{res.subtitle}</div>
                </div>
                {res.badge && (
                  <span className={`badge badge-${res.badgeType || 'info'}`}>{res.badge}</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="header__right">
        {/* Mode Switcher */}
        <div className="header__mode-pill">
          <button
            className={`header__mode-btn ${operatingMode === 'LIVE' ? 'header__mode-btn--active' : ''}`}
            onClick={() => {
              setOperatingMode('LIVE');
              if (window.location.pathname === '/simulation') navigate('/dashboard');
            }}
          >
            LIVE
          </button>
          <button
            className={`header__mode-btn ${operatingMode === 'SIMULATION' ? 'header__mode-btn--active' : ''}`}
            onClick={() => {
              setOperatingMode('SIMULATION');
              navigate('/simulation');
            }}
          >
            SIM
          </button>
        </div>

        {/* System Status */}
        <div className={`header__status ${wsConnected ? 'header__status--live' : 'header__status--offline'}`}>
          <span className={`header__status-dot ${wsConnected ? 'pulse-live' : ''}`} />
          <span className="header__status-text">{wsConnected ? 'Live' : 'Offline'}</span>
        </div>

        {/* Notifications */}
        <div className="header__notif-wrap" ref={notifRef}>
          <button
            className="header__icon-btn"
            onClick={() => {
              setShowNotifications(!showNotifications);
              if (!showNotifications) clearUnreadAlerts();
            }}
            aria-label="Notifications"
          >
            <Bell size={18} />
            {unreadAlertsCount > 0 && (
              <span className="header__icon-badge">{unreadAlertsCount}</span>
            )}
          </button>

          {showNotifications && (
            <div className="header__dropdown header__notif-panel fade-in">
              <div className="header__dropdown-header">
                <div>
                  <h4>Alerts</h4>
                  <p>Recent security incidents</p>
                </div>
                <Link to="/alerts" onClick={() => setShowNotifications(false)} className="header__dropdown-link">
                  View All
                </Link>
              </div>
              <div className="header__notif-list">
                {recentAlerts.slice(0, 5).map((al) => (
                  <div
                    key={al.id}
                    className="header__notif-item"
                    onClick={() => { setShowNotifications(false); navigate(`/users/${al.user_id}`); }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: '0.8rem' }}>{al.user_id}</strong>
                      <span className={`badge badge-${al.severity.toLowerCase()}`} style={{ fontSize: '0.62rem' }}>
                        {al.severity} · {al.risk_score}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', margin: '3px 0 1px' }}>
                      {al.description}
                    </p>
                    <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                      {new Date(al.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
                {recentAlerts.length === 0 && (
                  <div className="empty-state" style={{ padding: '24px 16px' }}>
                    <CheckCircle size={20} style={{ color: '#22C55E' }} />
                    <span className="empty-state__desc">No active incidents</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Menu */}
        <div className="header__user-wrap" ref={userMenuRef}>
          <button className="header__user-btn" onClick={() => setShowUserMenu(!showUserMenu)} aria-label="User menu">
            <div className="header__avatar">{(username || 'A')[0].toUpperCase()}</div>
            <span className="header__username">{username || 'admin'}</span>
            <ChevronDown size={13} style={{ color: 'var(--text-muted)' }} />
          </button>

          {showUserMenu && (
            <div className="header__dropdown header__user-dropdown fade-in">
              <div className="header__dropdown-header">
                <strong>{username || 'admin'}</strong>
                <span>SOC Analyst</span>
              </div>
              <div className="header__dropdown-divider" />
              <Link to="/about" className="header__dropdown-item" onClick={() => setShowUserMenu(false)}>
                <Shield size={14} /> System Info
              </Link>
              <Link to="/portal" className="header__dropdown-item" onClick={() => setShowUserMenu(false)}>
                <User size={14} /> Employee Portal
              </Link>
              <div className="header__dropdown-divider" />
              <button className="header__dropdown-item text-danger" onClick={logout}>
                <LogOut size={14} /> Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
