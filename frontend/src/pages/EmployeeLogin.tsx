import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Briefcase, Eye, EyeOff, AlertCircle, ShieldCheck, ArrowRight, UserCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import api from '../api/client';
import './EmployeeLogin.css';

export default function EmployeeLoginPage() {
  const [username, setUsername] = useState('U102');
  const [password, setPassword] = useState('EmployeePass123');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSelectPreset = (user: string) => {
    setUsername(user);
    setPassword('EmployeePass123');
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await login(username.trim().toUpperCase(), password);
      // Ingest employee login session event to backend
      try {
        await api.post('/employee/session/login');
      } catch (err) {
        // Non-blocking telemetry ingestion
        console.warn('Login session telemetry notice:', err);
      }

      if (res.userType === 'ROLE_EMPLOYEE' || res.userType === 'ROLE_ADMIN') {
        navigate('/employee');
      } else {
        navigate('/dashboard');
      }
    } catch {
      setError('Invalid Employee ID or password. Try U102 / EmployeePass123');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-login-container">
      <div className="emp-login-card">
        {/* Top corporate header */}
        <div className="emp-login-header">
          <div className="emp-login-brand">
            <div className="emp-login-brand-icon">
              <Briefcase size={22} />
            </div>
            <div>
              <h1 className="emp-login-title">Sentinel Enterprise</h1>
              <span className="emp-login-subtitle">Corporate Staff Portal</span>
            </div>
          </div>
          <div className="emp-login-security-badge">
            <span className="emp-badge-pulse" />
            <ShieldCheck size={14} />
            <span>Monitored Workspace</span>
          </div>
        </div>

        {/* Informational Banner */}
        <div className="emp-login-notice">
          <p>
            Please authenticate using your assigned Corporate Employee ID to access intranet documents, department resources, and project workspaces.
          </p>
        </div>

        {/* Login form */}
        <form className="emp-login-form" onSubmit={handleSubmit}>
          {error && (
            <div className="emp-login-error">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          <div className="emp-form-group">
            <label htmlFor="emp-username" className="emp-label">Employee ID</label>
            <div className="emp-input-wrapper">
              <input
                id="emp-username"
                type="text"
                className="emp-input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. U102"
                autoComplete="username"
                required
              />
            </div>
          </div>

          <div className="emp-form-group">
            <label htmlFor="emp-password" className="emp-label">Corporate Password</label>
            <div className="emp-input-wrapper">
              <input
                id="emp-password"
                type={showPw ? 'text' : 'password'}
                className="emp-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="emp-pw-toggle"
                onClick={() => setShowPw(!showPw)}
                aria-label="Toggle password visibility"
              >
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Quick preset chips for rapid testing */}
          <div className="emp-presets-section">
            <span className="emp-presets-title">Demo Employee Accounts:</span>
            <div className="emp-presets-chips">
              <button
                type="button"
                className={`emp-preset-chip ${username === 'U102' ? 'active' : ''}`}
                onClick={() => handleSelectPreset('U102')}
              >
                <UserCheck size={12} />
                <span>U102 (John Doe)</span>
              </button>
              <button
                type="button"
                className={`emp-preset-chip ${username === 'U101' ? 'active' : ''}`}
                onClick={() => handleSelectPreset('U101')}
              >
                <UserCheck size={12} />
                <span>U101 (Alice Vance)</span>
              </button>
              <button
                type="button"
                className={`emp-preset-chip ${username === 'U103' ? 'active' : ''}`}
                onClick={() => handleSelectPreset('U103')}
              >
                <UserCheck size={12} />
                <span>U103 (Finance)</span>
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="emp-submit-btn"
            disabled={loading}
          >
            {loading ? (
              <span>Authenticating...</span>
            ) : (
              <>
                <span>Sign In to Portal</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        {/* Footer with telemetry status and SOC switcher */}
        <div className="emp-login-footer">
          <div className="emp-footer-status">
            <span className="emp-status-indicator active" />
            <span>Security Monitoring: <strong>Active</strong> • Sentinel Engine v2.0</span>
          </div>
          <div className="emp-footer-switch">
            <span>SOC Analyst or Administrator? </span>
            <Link to="/login" className="emp-soc-link">
              Access SOC Console &rarr;
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
