import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Eye, EyeOff, AlertCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import './Login.css';

export default function LoginPage() {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('AdminPass123');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await login(username, password);
      if (res.userType === 'ROLE_EMPLOYEE') {
        navigate('/employee');
      } else {
        navigate('/dashboard');
      }
    } catch {
      setError('Invalid credentials. SOC Operator credentials: admin / AdminPass123');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-root">
      <div className="login-card">
        <div className="login-header">
          <div className="login-brand-icon">
            <Shield size={24} />
          </div>
          <h1>Sentinel UBA</h1>
          <p className="login-subtitle">Security Operations Center & Operator Console</p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          {error && (
            <div className="login-error-banner">
              <AlertCircle size={15} />
              <span>{error}</span>
            </div>
          )}

          <div className="login-field">
            <label htmlFor="login-username">Operator Username</label>
            <input
              id="login-username"
              type="text"
              className="login-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. admin"
              autoComplete="username"
              required
            />
          </div>

          <div className="login-field">
            <label htmlFor="login-password">Security Passkey</label>
            <div className="login-pw-wrapper">
              <input
                id="login-password"
                type={showPw ? 'text' : 'password'}
                className="login-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="login-pw-toggle"
                onClick={() => setShowPw(!showPw)}
                aria-label="Toggle password visibility"
              >
                {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary login-submit-btn"
            disabled={loading}
          >
            <span>{loading ? 'Authenticating Operator...' : 'Sign In to Console'}</span>
            <ArrowRight size={14} />
          </button>
        </form>

        <div className="login-footer">
          <div className="demo-credentials-pill">
            <span className="demo-label">Demo Operator:</span>
            <code>admin</code> / <code>AdminPass123</code>
          </div>

          <div className="employee-switch-link">
            <span>Corporate Employee / Staff Member?</span>
            <a href="/employee/login">
              Access Employee Portal &rarr;
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
