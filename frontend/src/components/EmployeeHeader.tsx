import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Briefcase,
  FileText,
  Compass,
  Clock,
  User,
  LogOut,
  ShieldCheck,
  Home,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import api from '../api/client';
import { getDisplayName, getInitials } from '../utils/userDirectory';
import './EmployeeHeader.css';

const NAV_ITEMS = [
  { to: '/employee', label: 'Home', icon: Home, end: true },
  { to: '/employee/documents', label: 'Documents', icon: FileText, end: false },
  { to: '/employee/resources', label: 'Resources', icon: Compass, end: false },
  { to: '/employee/activity', label: 'My Activity', icon: Clock, end: false },
  { to: '/employee/profile', label: 'Profile', icon: User, end: false },
];

export default function EmployeeHeader() {
  const { username, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  const handleLogout = async () => {
    try {
      await api.post('/employee/session/logout');
    } catch (err) {
      console.warn('Logout session telemetry notice:', err);
    }
    logout();
    navigate('/employee/login');
  };

  return (
    <header className="emp-navbar">
      <div className="emp-navbar-container">
        {/* Brand logo & portal title */}
        <div className="emp-navbar-brand">
          <div className="emp-brand-icon">
            <Briefcase size={19} />
          </div>
          <div className="emp-brand-text">
            <span className="emp-brand-name">Sentinel UBA</span>
            <span className="emp-brand-badge">Employee Portal</span>
          </div>
        </div>

        {/* Desktop Navigation items */}
        <nav className="emp-navbar-links" aria-label="Employee Portal Navigation">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `emp-nav-link ${isActive ? 'active' : ''}`}
            >
              <item.icon size={15} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Right side status, user badge, and logout */}
        <div className="emp-navbar-right">
          <div
            className="emp-monitoring-status"
            title="Your activity on this portal is recorded for enterprise security and compliance"
          >
            <span className="emp-monitoring-pulse" />
            <ShieldCheck size={14} />
            <span className="emp-monitoring-text">Monitoring Active</span>
          </div>

          <div className="emp-user-badge">
            <div className="emp-user-avatar">{getInitials(username)}</div>
            <div className="emp-user-info">
              <span className="emp-user-name">{getDisplayName(username)}</span>
              <span className="emp-user-role">{username || 'Staff'}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="emp-logout-btn"
            title="Sign out of Employee Portal"
          >
            <LogOut size={15} />
            <span>Sign Out</span>
          </button>

          <button
            type="button"
            className="emp-mobile-toggle"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle employee navigation"
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.nav
            className="emp-mobile-menu"
            initial={shouldReduceMotion ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.16 }}
            aria-label="Mobile Employee Navigation"
          >
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `emp-mobile-link ${isActive ? 'active' : ''}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                <item.icon size={16} />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
