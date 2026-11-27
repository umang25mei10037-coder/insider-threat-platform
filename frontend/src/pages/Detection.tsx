import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cpu, Database, AlertTriangle, Layers, ArrowRight, ShieldCheck, Activity, Clock, FileText, HardDrive, Network, CheckCircle } from 'lucide-react';
import api from '../api/client';
import './Detection.css';

interface DetectionData {
  model_online: boolean;
  total_alerts: number;
}

export default function DetectionPage() {
  const [data, setData] = useState<DetectionData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/detection/status')
      .then((r) => setData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const featureVector = [
    { name: 'Login Hour Anomaly', icon: Clock, normal: '09:00 - 18:00', weight: '20%', desc: 'Measures deviation from standard working hours window' },
    { name: 'File Query Volume', icon: FileText, normal: '20 - 60 files/day', weight: '25%', desc: 'Identifies mass enumeration and directory harvesting spikes' },
    { name: 'Sensitive File Access', icon: ShieldCheck, normal: '0 - 2 files/day', weight: '30%', desc: 'Monitors classified Project Zenith and core IP document reads' },
    { name: 'USB Device Mounting', icon: HardDrive, normal: '0 mounts/day', weight: '15%', desc: 'Intercepts unauthorized mass storage hardware connections' },
    { name: 'Data Egress Volume', icon: Network, normal: '< 50 MB/day', weight: '10%', desc: 'Calculates bulk outbound transfer payloads to external drives' },
  ];

  return (
    <div className="detection-root">
      {/* ── Breadcrumb & Page Header ────────────────────────────────── */}
      <div className="breadcrumb">
        <Link to="/dashboard">Sentinel</Link>
        <span className="breadcrumb-separator">/</span>
        <span className="breadcrumb-current">Detection Engine</span>
      </div>

      <header className="page-header">
        <div className="page-header-text">
          <h1>Detection Engine & ML Architecture</h1>
          <p>Unsupervised Isolation Forest anomaly detection combined with multi-factor Risk Fusion scoring.</p>
        </div>
        <div className="detection-status-badge">
          <CheckCircle size={15} style={{ color: 'var(--success)' }} />
          <span>{loading ? 'Validating Model...' : data?.model_online ? 'Isolation Forest Active & Serving' : 'Engine Ready'}</span>
        </div>
      </header>

      {/* ── Model Architecture Overview ─────────────────────────────── */}
      <div className="detection-kpi-grid">
        <div className="card detection-metric-card">
          <div className="metric-icon-wrap" style={{ background: '#eff6ff', color: 'var(--primary)' }}>
            <Cpu size={20} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Model Architecture</span>
            <strong className="metric-val">Isolation Forest</strong>
            <span className="metric-sub text-muted">200 Estimators • Contamination: 0.05</span>
          </div>
        </div>

        <div className="card detection-metric-card">
          <div className="metric-icon-wrap" style={{ background: '#fef3c7', color: 'var(--warning)' }}>
            <AlertTriangle size={20} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Generated Alerts</span>
            <strong className="metric-val text-mono">{data?.total_alerts || 0}</strong>
            <span className="metric-sub text-muted">Logged across system baseline</span>
          </div>
        </div>

        <div className="card detection-metric-card">
          <div className="metric-icon-wrap" style={{ background: '#f0fdf4', color: 'var(--success)' }}>
            <Layers size={20} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Feature Vector</span>
            <strong className="metric-val">5 Parameters</strong>
            <span className="metric-sub text-muted">Multivariate behavioral drift analysis</span>
          </div>
        </div>
      </div>

      {/* ── 5-Stage Behavioral Pipeline ─────────────────────────────── */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Detection & Scoring Pipeline</h2>
          <p className="card-subtitle">End-to-end workflow from telemetry ingestion to explainable SOC alerts.</p>
        </div>

        <div className="pipeline-flow-grid">
          {[
            { step: '01', title: 'Telemetry Ingestion', desc: 'Real-time normalization of login events, file reads, and USB insertions.', icon: Activity },
            { step: '02', title: 'Feature Extraction', desc: 'Extraction of rolling volumetric, temporal, and clearance-boundary metrics.', icon: Layers },
            { step: '03', title: 'Isolation Forest ML', desc: 'Tree-based anomaly scoring isolating high-dimensional outliers.', icon: Cpu },
            { step: '04', title: 'Risk Fusion Engine', desc: 'Multi-factor Bayesian risk synthesis weighted by asset criticality.', icon: Database },
            { step: '05', title: 'Incident Prioritization', desc: 'Alert triage with explainable root-cause evidence for analysts.', icon: ShieldCheck },
          ].map((item, idx) => (
            <div key={item.step} className="pipeline-step-item">
              <div className="pipeline-step-top">
                <span className="pipeline-num text-mono">{item.step}</span>
                <item.icon size={16} className="text-primary" />
              </div>
              <h3 className="pipeline-title">{item.title}</h3>
              <p className="pipeline-desc">{item.desc}</p>
              {idx < 4 && <ArrowRight size={14} className="pipeline-connector-icon" />}
            </div>
          ))}
        </div>
      </div>

      {/* ── Feature Vector Baseline Table ───────────────────────────── */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Feature Vector & Baseline Thresholds</h2>
          <p className="card-subtitle">Core dimensions evaluated for every employee to detect behavioral anomalies.</p>
        </div>

        <div className="data-table-container" style={{ border: 'none', borderRadius: 0 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Evaluated Parameter</th>
                <th style={{ width: '160px' }}>Calibrated Baseline</th>
                <th style={{ width: '120px' }}>Model Weight</th>
                <th>Detection Rationale</th>
              </tr>
            </thead>
            <tbody>
              {featureVector.map((f) => (
                <tr key={f.name}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <f.icon size={15} className="text-primary" />
                      <strong style={{ fontSize: '0.85rem' }}>{f.name}</strong>
                    </div>
                  </td>
                  <td>
                    <span className="text-mono" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {f.normal}
                    </span>
                  </td>
                  <td>
                    <span className="badge badge-info">{f.weight}</span>
                  </td>
                  <td>
                    <span style={{ fontSize: '0.825rem', color: 'var(--text-secondary)' }}>
                      {f.desc}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
