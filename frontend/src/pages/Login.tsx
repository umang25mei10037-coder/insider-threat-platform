import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Shield,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowRight,
  Lock,
  User,
  Activity,
  Brain,
  ShieldCheck,
  Loader2,
  Info,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import CyberNetworkIllustration from '../components/auth/CyberNetworkIllustration';
import '../components/auth/AuthLayout.css';

const REMEMBER_KEY = 'sentinel_remembered_soc_user';

export default function LoginPage() {
  const remembered = localStorage.getItem(REMEMBER_KEY);
  const [username, setUsername] = useState(remembered || 'admin');
  const [password, setPassword] = useState('AdminPass123');
  const [rememberMe, setRememberMe] = useState(Boolean(remembered));
  const [showPw, setShowPw] = useState(false);
  const [showForgotInfo, setShowForgotInfo] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ username?: string; password?: string }>({});
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();

  const validate = () => {
    const next: { username?: string; password?: string } = {};
    if (!username.trim()) next.username = 'Operator username or email is required.';
    if (!password) next.password = 'Security passkey is required.';
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!validate()) return;

    setLoading(true);
    try {
      if (rememberMe) {
        localStorage.setItem(REMEMBER_KEY, username.trim());
      } else {
        localStorage.removeItem(REMEMBER_KEY);
      }

      const res = await login(username.trim(), password);
      if (res.userType === 'ROLE_EMPLOYEE') {
        navigate('/employee');
      } else {
        navigate('/dashboard');
      }
    } catch {
      setError('Authentication failed. Verify your operator credentials (demo: admin / AdminPass123).');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-split-root">
      {/* Left Brand & Intelligence Panel */}
      <section className="auth-brand-panel" aria-label="Sentinel UBA Overview">
        <div className="auth-brand-top">
          <div className="auth-logo-row">
            <div className="auth-logo-mark">
              <Shield size={20} />
            </div>
            <div>
              <span className="auth-logo-name">Sentinel UBA</span>
              <span className="auth-logo-tag">Enterprise Security Operations</span>
            </div>
          </div>
          <div className="auth-env-pill">
            <span className="auth-env-dot" />
            <span>SOC Console v2.0</span>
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
            Continuous AI-powered user behaviour analytics combining unsupervised Isolation Forest anomaly detection with real-time Risk Fusion scoring across your enterprise workforce.
          </p>

          <div className="auth-highlights-grid">
            <div className="auth-highlight-item">
              <div className="auth-highlight-icon">
                <Brain size={15} />
              </div>
              <div>
                <strong>Behavioural Baselines</strong>
                <span>Automated per-user drift & anomaly scoring</span>
              </div>
            </div>
            <div className="auth-highlight-item">
              <div className="auth-highlight-icon">
                <Activity size={15} />
              </div>
              <div>
                <strong>Live SOC Telemetry</strong>
                <span>Sub-second WebSocket event correlation</span>
              </div>
            </div>
            <div className="auth-highlight-item">
              <div className="auth-highlight-icon">
                <ShieldCheck size={15} />
              </div>
              <div>
                <strong>Role-Based Access</strong>
                <span>Strict SOC & employee boundary enforcement</span>
              </div>
            </div>
            <div className="auth-highlight-item">
              <div className="auth-highlight-icon">
                <Lock size={15} />
              </div>
              <div>
                <strong>Explainable Risk</strong>
                <span>Auditable incident timelines & AI triage</span>
              </div>
            </div>
          </div>
        </motion.div>

        <div className="auth-brand-footer">
          <span>Sentinel Enterprise Security Platform</span>
          <span>TLS Encrypted Session · RBAC Enforced</span>
        </div>
      </section>

      {/* Right Authentication Form Panel */}
      <section className="auth-form-panel">
        <motion.div
          className="auth-card"
          initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="auth-card-header">
            <div className="auth-role-pill">
              <Shield size={12} />
              <span>SOC Analyst & Administrator</span>
            </div>
            <h2 className="auth-card-title">Sign in to Command Center</h2>
            <p className="auth-card-subtitle">
              Authenticate with your operator account to access investigations and telemetry.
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
                  Self-service password reset is disabled for SOC operator accounts. Contact your Lead Security Administrator or use the demo operator credentials below.
                </span>
              </div>
            )}

            <div className="auth-field">
              <label htmlFor="login-username" className="auth-label">
                Username or Email
              </label>
              <div className="auth-input-wrap">
                <User size={15} className="auth-input-icon" />
                <input
                  id="login-username"
                  type="text"
                  className={`auth-input ${fieldErrors.username ? 'auth-input-error' : ''}`}
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (fieldErrors.username) setFieldErrors((p) => ({ ...p, username: undefined }));
                  }}
                  placeholder="e.g. admin or soc_analyst"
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
                <label htmlFor="login-password" className="auth-label">
                  Security Passkey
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
                  id="login-password"
                  type={showPw ? 'text' : 'password'}
                  className={`auth-input ${fieldErrors.password ? 'auth-input-error' : ''}`}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                  }}
                  placeholder="Enter your passkey"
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
                <span>Remember operator username</span>
              </label>
            </div>

            <button
              type="submit"
              className="btn btn-primary auth-submit-btn"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="spin" />
                  <span>Authenticating Operator...</span>
                </>
              ) : (
                <>
                  <span>Sign In to SOC Console</span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>

          <div className="auth-card-footer">
            <div className="auth-demo-pill">
              <span>Demo Operator:</span>
              <span>
                <code>admin</code> / <code>AdminPass123</code>
              </span>
            </div>

            <div className="auth-switch-row">
              <span>Corporate Staff Member?</span>
              <Link to="/employee/login" className="auth-switch-link">
                <span>Employee Portal</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </motion.div>
      </section>
    </div>
  );
}
