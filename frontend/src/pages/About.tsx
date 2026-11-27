import { Link } from 'react-router-dom';
import { Shield, Brain, Lock, Zap, Database, Code, CheckCircle2 } from 'lucide-react';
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
  return (
    <div className="about-root">
      {/* ── Breadcrumb & Page Header ────────────────────────────────── */}
      <div className="breadcrumb">
        <Link to="/dashboard">Sentinel</Link>
        <span className="breadcrumb-separator">/</span>
        <span className="breadcrumb-current">System Architecture</span>
      </div>

      <header className="page-header">
        <div className="page-header-text">
          <h1>System Architecture & Project Specifications</h1>
          <p>Sentinel UBA v2.0 • AI-Driven Insider Threat Detection & User Behavior Analytics Platform.</p>
        </div>
        <div className="about-version-badge">
          <Shield size={14} className="text-primary" />
          <span>v2.0 Enterprise Release</span>
        </div>
      </header>

      {/* ── Architecture Hero Card ──────────────────────────────────── */}
      <div className="card about-hero-card">
        <div className="about-hero-content">
          <h2>Continuous Enterprise Insider Threat Intelligence</h2>
          <p>
            Sentinel UBA provides automated, real-time insider threat detection across enterprise environments.
            By correlating individual user behavioral baselines with multi-dimensional Isolation Forest machine learning
            and a contextual Risk Fusion Engine, Sentinel isolates unauthorized data access, abnormal temporal activity,
            and external hardware usage before data loss occurs.
          </p>
        </div>
      </div>

      {/* ── Core Detection Pipeline ─────────────────────────────────── */}
      <div className="card">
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
      </div>

      {/* ── Technology Stack ────────────────────────────────────────── */}
      <div className="card">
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
      </div>

      {/* ── Project Team ────────────────────────────────────────────── */}
      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h2 className="card-title">Research & Engineering Team</h2>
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
      </div>

      <footer className="about-footer">
        <p>© 2026 Sentinel UBA Platform • Final Project Demonstration • VIT Bhopal University</p>
      </footer>
    </div>
  );
}
