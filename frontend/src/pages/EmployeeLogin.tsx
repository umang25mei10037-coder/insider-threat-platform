import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Briefcase,
  Eye,
  EyeOff,
  AlertCircle,
  ShieldCheck,
  ArrowRight,
  UserCheck,
  Lock,
  User,
  FileText,
  Clock,
  Loader2,
  Info,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import api from '../api/client';
import CyberNetworkIllustration from '../components/auth/CyberNetworkIllustration';
import '../components/auth/AuthLayout.css';

const REMEMBER_EMP_KEY = 'sentinel_remembered_emp_user';

export default function EmployeeLoginPage() {
  const remembered = localStorage.getItem(REMEMBER_EMP_KEY);
  const [username, setUsername] = useState(remembered || 'U102');
  const [password, setPassword] = useState('EmployeePass123');
  const [rememberMe, setRememberMe] = useState(Boolean(remembered));
  const [showPw, setShowPw] = useState(false);
  const [showForgotInfo, setShowForgotInfo] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ username?: string; password?: string }>({});
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();

  const handleSelectPreset = (user: string) => {
    setUsername(user);
    setPassword('EmployeePass123');
    setError('');
    setFieldErrors({});
  };

  const validate = () => {
    const next: { username?: string; password?: string } = {};
    if (!username.trim()) next.username = 'Corporate Employee ID is required.';
    if (!password) next.password = 'Corporate password is required.';
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!validate()) return;

    setLoading(true);
    try {
      const normalizedUser = username.trim().toUpperCase();
      if (rememberMe) {
        localStorage.setItem(REMEMBER_EMP_KEY, normalizedUser);
      } else {
        localStorage.removeItem(REMEMBER_EMP_KEY);
      }

      const res = await login(normalizedUser, password);

      try {
        await api.post('/employee/session/login');
      } catch (err) {
        console.warn('Login session telemetry notice:', err);
      }

      if (res.userType === 'ROLE_EMPLOYEE' || res.userType === 'ROLE_ADMIN') {
        navigate('/employee');
      } else {
        navigate('/dashboard');
      }
    } catch {
      setError('Invalid Employee ID or password. Try U102 / EmployeePass123.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-split-root">
      {/* Left Brand & Workspace Panel */}
      <section className="auth-brand-panel" aria-label="Sentinel Employee Workspace">
        <div className="auth-brand-top">
          <div className="auth-logo-row">
            <div className="auth-logo-mark">
              <Briefcase size={20} />
            </div>
            <div>
              <span className="auth-logo-name">Sentinel UBA</span>
              <span className="auth-logo-tag">Corporate Employee Workspace</span>
            </div>
          </div>
          <div className="auth-env-pill">
            <span className="auth-env-dot" />
            <span>Monitored Intranet</span>
          </div>
        </div>

        <motion.div
          className="auth-brand-center"
          initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          <CyberNetworkIllustration />

          <h1 className="auth-hero-heading">Intelligent Insider Threat Detection.</h1>
          <p className="auth-hero-desc">
            Sign in with your corporate credentials to access internal documents, project repositories, and your personal compliance activity log. All workspace interactions are protected by Sentinel AI telemetry.
          </p>

          <div className="auth-highlights-grid">
            <div className="auth-highlight-item">
              <div className="auth-highlight-icon">
                <FileText size={15} />
              </div>
              <div>
                <strong>Document Repository</strong>
                <span>Authorized access to corporate files & policies</span>
              </div>
            </div>
            <div className="auth-highlight-item">
              <div className="auth-highlight-icon">
                <Clock size={15} />
              </div>
              <div>
                <strong>Session Transparency</strong>
                <span>View your own audit trail & workstation sessions</span>
              </div>
            </div>
          </div>
        </motion.div>

        <div className="auth-brand-footer">
          <span>Sentinel Enterprise Intranet</span>
          <span>Security Monitoring Active · Compliance Enforced</span>
        </div>
      </section>

      {/* Right Employee Login Form */}
      <section className="auth-form-panel">
        <motion.div
          className="auth-card"
          initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="auth-card-header">
            <div className="auth-role-pill">
              <ShieldCheck size={12} />
              <span>Corporate Staff Portal</span>
            </div>
            <h2 className="auth-card-title">Employee Sign In</h2>
            <p className="auth-card-subtitle">
              Enter your assigned Employee ID to launch your monitored workspace.
            </p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {error && (
              <div className="auth-error-banner" role="alert">
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{error}</span>
              </div>
            )}

            {showForgotInfo && (
              <div className="auth-info-banner" role="status">
                <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>
                  Password resets are handled by IT Security. For demonstration accounts, use password <code>EmployeePass123</code>.
                </span>
              </div>
            )}

            <div className="auth-field">
              <label htmlFor="emp-username" className="auth-label">
                Employee ID
              </label>
              <div className="auth-input-wrap">
                <User size={15} className="auth-input-icon" />
                <input
                  id="emp-username"
                  type="text"
                  className={`auth-input ${fieldErrors.username ? 'auth-input-error' : ''}`}
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (fieldErrors.username) setFieldErrors((p) => ({ ...p, username: undefined }));
                  }}
                  placeholder="e.g. U102"
                  autoComplete="username"
                  required
                />
              </div>
              {fieldErrors.username && (
                <span className="auth-field-error">{fieldErrors.username}</span>
              )}
            </div>

            <div className="auth-field">
              <div className="auth-field-header">
                <label htmlFor="emp-password" className="auth-label">
                  Corporate Password
                </label>
                <button
                  type="button"
                  className="auth-forgot-link"
                  onClick={() => setShowForgotInfo((v) => !v)}
                >
                  Forgot password?
                </button>
              </div>
              <div className="auth-input-wrap">
                <Lock size={15} className="auth-input-icon" />
                <input
                  id="emp-password"
                  type={showPw ? 'text' : 'password'}
                  className={`auth-input ${fieldErrors.password ? 'auth-input-error' : ''}`}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                  }}
                  placeholder="Enter password"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="auth-pw-toggle"
                  onClick={() => setShowPw(!showPw)}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                >
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {fieldErrors.password && (
                <span className="auth-field-error">{fieldErrors.password}</span>
              )}
            </div>

            <div className="auth-options-row">
              <label className="auth-remember-label">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Remember Employee ID</span>
              </label>
            </div>

            {/* Quick demo employee presets */}
            <div className="auth-presets-box">
              <span className="auth-presets-label">Demo Employee Accounts</span>
              <div className="auth-presets-chips">
                <button
                  type="button"
                  className={`auth-preset-chip ${username.toUpperCase() === 'U102' ? 'active' : ''}`}
                  onClick={() => handleSelectPreset('U102')}
                >
                  <UserCheck size={12} />
                  <span>U102 (John Doe)</span>
                </button>
                <button
                  type="button"
                  className={`auth-preset-chip ${username.toUpperCase() === 'U101' ? 'active' : ''}`}
                  onClick={() => handleSelectPreset('U101')}
                >
                  <UserCheck size={12} />
                  <span>U101 (Alice Vance)</span>
                </button>
                <button
                  type="button"
                  className={`auth-preset-chip ${username.toUpperCase() === 'U103' ? 'active' : ''}`}
                  onClick={() => handleSelectPreset('U103')}
                >
                  <UserCheck size={12} />
                  <span>U103 (Sarah Jenkins)</span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary auth-submit-btn"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="spin" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <>
                  <span>Sign In to Employee Portal</span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>

          <div className="auth-card-footer">
            <div className="auth-switch-row">
              <span>SOC Analyst or Administrator?</span>
              <Link to="/login" className="auth-switch-link">
                <span>Access SOC Console</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </motion.div>
      </section>
    </div>
  );
}
