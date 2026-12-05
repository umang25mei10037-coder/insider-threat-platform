import { Shield, Brain, Lock, Zap, Database, Code, CheckCircle2, Server, Radio, RefreshCw, Palette, Check } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTelemetry } from '../contexts/TelemetryContext';
import { useThemeTemplate, COLOR_TEMPLATES } from '../contexts/ThemeContext';
import { PageTransition, MotionCard } from '../components/ui/EnterpriseUI';
import './About.css';

const TEAM = [
  { name: 'Umang', role: 'Project Lead & ML Engineer', initial: 'U' },
  { name: 'Sonu', role: 'Backend Developer', initial: 'S' },
  { name: 'Happy', role: 'Frontend Developer', initial: 'H' },
  { name: 'Tushar', role: 'Database & DevOps', initial: 'T' },
  { name: 'Rajat', role: 'Security Analyst & QA', initial: 'R' },
];

const TECH = [
  { name: 'React + TypeScript', desc: 'Enterprise Frontend Architecture', icon: Code },
  { name: 'FastAPI (Python)', desc: 'High-Performance Async API & WebSockets', icon: Zap },
  { name: 'SQLite + SQLAlchemy', desc: 'Relational Database & Audit Store', icon: Database },
  { name: 'Isolation Forest ML', desc: 'Unsupervised Outlier Detection Engine', icon: Brain },
  { name: 'JWT & Role RBAC', desc: 'Anti-Spoofing Identity Enforcement', icon: Lock },
];

export default function AboutPage() {
  const { username, userType } = useAuth();
  const { systemHealth, wsConnected, refreshHealth } = useTelemetry();
  const { template, setTemplate } = useThemeTemplate();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshHealth();
    setTimeout(() => setRefreshing(false), 400);
  };

  return (
    <PageTransition className="about-root">
      {/* ── Page Header ─────────────────────────────────────────────── */}
      <header className="page-header">
        <div className="page-header-text">
          <h1>Settings &amp; System Architecture</h1>
          <p>
            Sentinel UBA v2.0 platform configuration, live service diagnostics, and detection architecture.
          </p>
        </div>
        <div className="about-version-badge">
          <Shield size={14} className="text-primary" />
          <span>v2.0 Enterprise Release</span>
        </div>
      </header>

      {/* ── Appearance & Colour Templates ───────────────────────────── */}
      <MotionCard delay={0.02}>
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Palette size={17} className="text-primary" />
            <h2 className="card-title">Appearance &amp; Colour Templates</h2>
          </div>
          <p className="card-subtitle">Choose an enterprise colour palette for the Sentinel UBA workspace</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, padding: 20 }}>
          {COLOR_TEMPLATES.map((t) => {
            const active = template === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTemplate(t.id)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  padding: 14,
                  borderRadius: 10,
                  border: active ? `2px solid ${t.primary}` : '1px solid var(--border-color)',
                  background: active ? 'var(--primary-subtle)' : 'var(--bg-surface)',
                  textAlign: 'left',
                  boxShadow: active ? 'var(--shadow-sm)' : 'none',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                  <div style={{ display: 'flex', gap: 5 }}>
                    <span style={{ width: 18, height: 18, borderRadius: 4, background: t.sidebar }} />
                    <span style={{ width: 18, height: 18, borderRadius: 4, background: t.primary }} />
                    <span style={{ width: 18, height: 18, borderRadius: 4, background: t.secondary }} />
                  </div>
                  {active && <Check size={15} style={{ color: t.primary }} />}
                </div>
                <div>
                  <strong style={{ display: 'block', fontSize: '0.88rem', color: 'var(--text-primary)' }}>{t.name}</strong>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t.description}</span>
                </div>
              </button>
            );
          })}
        </div>
      </MotionCard>

      {/* ── Live Platform Settings & Status ─────────────────────────── */}
      <MotionCard delay={0.04}>
        <div className="card-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h2 className="card-title">Platform Configuration &amp; Diagnostics</h2>
            <p className="card-subtitle">Active session, RBAC role, and backend telemetry health</p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleRefresh} disabled={refreshing}>
            <RefreshCw size={13} className={refreshing ? 'spin' : ''} />
            <span>{refreshing ? 'Checking...' : 'Check Health'}</span>
          </button>
        </div>

        <div className="about-tech-grid" style={{ padding: 20 }}>
          <div className="about-tech-card">
            <div className="about-tech-icon">
              <Lock size={18} className="text-primary" />
            </div>
            <div className="about-tech-text">
              <strong>Active Operator</strong>
              <span>{username || 'admin'} · {userType || 'ROLE_ADMIN'}</span>
            </div>
          </div>

          <div className="about-tech-card">
            <div className="about-tech-icon">
              <Server size={18} className="text-primary" />
            </div>
            <div className="about-tech-text">
              <strong>API Backend ({systemHealth.apiStatus})</strong>
              <span>Latency: {systemHealth.apiLatencyMs}ms · /api/v1</span>
            </div>
          </div>

          <div className="about-tech-card">
            <div className="about-tech-icon">
              <Radio size={18} className={wsConnected ? 'text-success' : 'text-warning'} />
            </div>
            <div className="about-tech-text">
              <strong>WebSocket Telemetry</strong>
              <span>{wsConnected ? 'Connected' : 'Reconnecting'} · {systemHealth.activeWsClients} active client(s)</span>
            </div>
          </div>
        </div>
      </MotionCard>

      {/* ── Core Detection Pipeline ─────────────────────────────────── */}
      <MotionCard delay={0.08}>
        <div className="card-header">
          <h2 className="card-title">Core Operational Methodology</h2>
          <p className="card-subtitle">4-stage threat progression pipeline from telemetry to SOC triage.</p>
        </div>

        <div className="about-pipeline-grid">
          {[
            { step: '01', title: 'Behavioral Calibration', desc: 'Ingest historic activity to calibrate user baseline metrics across login windows and file access patterns.' },
            { step: '02', title: 'Deviation Isolation', desc: 'Isolation Forest evaluates rolling feature vectors, calculating path length isolation scores.' },
            { step: '03', title: 'Risk Fusion Synthesis', desc: 'Combines ML anomaly scores with high-impact triggers (classified files, USB devices, off-hours).' },
            { step: '04', title: 'Explainable Triage', desc: 'Emits structured, human-readable alert reports detailing root cause evidence and mitigation steps.' },
          ].map((item) => (
            <div key={item.step} className="about-pipeline-card">
              <span className="pipeline-step-badge">{item.step}</span>
              <h3>{item.title}</h3>
              <p>{item.desc}</p>
            </div>
          ))}
        </div>
      </MotionCard>

      {/* ── Technology Stack ────────────────────────────────────────── */}
      <MotionCard delay={0.12}>
        <div className="card-header">
          <h2 className="card-title">Technology Infrastructure</h2>
          <p className="card-subtitle">Core frameworks powering the Sentinel UBA platform.</p>
        </div>

        <div className="about-tech-grid">
          {TECH.map((t) => (
            <div key={t.name} className="about-tech-card">
              <div className="about-tech-icon">
                <t.icon size={18} className="text-primary" />
              </div>
              <div className="about-tech-text">
                <strong>{t.name}</strong>
                <span>{t.desc}</span>
              </div>
            </div>
          ))}
        </div>
      </MotionCard>

      {/* ── Project Team ────────────────────────────────────────────── */}
      <MotionCard delay={0.16}>
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h2 className="card-title">Research &amp; Engineering Team</h2>
              <p className="card-subtitle">VIT Bhopal University • Cybersecurity Engineering Capstone Project</p>
            </div>
            <span className="badge badge-info" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <CheckCircle2 size={12} />
              <span>Capstone Final Project</span>
            </span>
          </div>
        </div>

        <div className="about-team-grid">
          {TEAM.map((member) => (
            <div key={member.name} className="about-team-card">
              <div className="about-team-avatar">{member.initial}</div>
              <strong>{member.name}</strong>
              <span className="text-muted">{member.role}</span>
            </div>
          ))}
        </div>
      </MotionCard>

      <footer className="about-footer">
        <p>&copy; 2026 Sentinel UBA Platform • Enterprise Security Operations</p>
      </footer>
    </PageTransition>
  );
}
