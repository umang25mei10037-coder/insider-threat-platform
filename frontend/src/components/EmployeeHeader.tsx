import { NavLink, useNavigate } from 'react-router-dom';
import { Briefcase, FileText, Compass, Clock, User, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import api from '../api/client';
import './EmployeeHeader.css';

export default function EmployeeHeader() {
  const { username, logout } = useAuth();
  const navigate = useNavigate();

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
            <Briefcase size={20} />
          </div>
          <div className="emp-brand-text">
            <span className="emp-brand-name">Sentinel UBA</span>
            <span className="emp-brand-badge">Employee Portal</span>
          </div>
        </div>

        {/* Navigation items */}
        <nav className="emp-navbar-links">
          <NavLink
            to="/employee"
            end
            className={({ isActive }) => `emp-nav-link ${isActive ? 'active' : ''}`}
          >
            <span>Home</span>
          </NavLink>
          <NavLink
            to="/employee/documents"
            className={({ isActive }) => `emp-nav-link ${isActive ? 'active' : ''}`}
          >
            <FileText size={16} />
            <span>Documents</span>
          </NavLink>
          <NavLink
            to="/employee/resources"
            className={({ isActive }) => `emp-nav-link ${isActive ? 'active' : ''}`}
          >
            <Compass size={16} />
            <span>Resources</span>
          </NavLink>
          <NavLink
            to="/employee/activity"
            className={({ isActive }) => `emp-nav-link ${isActive ? 'active' : ''}`}
          >
            <Clock size={16} />
            <span>My Activity</span>
          </NavLink>
          <NavLink
            to="/employee/profile"
            className={({ isActive }) => `emp-nav-link ${isActive ? 'active' : ''}`}
          >
            <User size={16} />
            <span>Profile</span>
          </NavLink>
        </nav>

        {/* Right side status, user badge, and logout */}
        <div className="emp-navbar-right">
          <div className="emp-monitoring-status" title="Your activity on this portal is recorded for enterprise security and compliance">
            <span className="emp-monitoring-pulse" />
            <ShieldCheck size={14} />
            <span className="emp-monitoring-text">Security Monitoring: Active</span>
          </div>

          <div className="emp-user-badge">
            <div className="emp-user-avatar">
              {(username || 'U').substring(0, 2).toUpperCase()}
            </div>
            <div className="emp-user-info">
              <span className="emp-user-name">{username || 'Employee'}</span>
              <span className="emp-user-role">Staff Member</span>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="emp-logout-btn"
            title="Sign out of Employee Portal"
          >
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
