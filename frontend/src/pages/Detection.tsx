import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Cpu,
  AlertTriangle,
  Layers,
  ArrowRight,
  ShieldCheck,
  Activity,
  Clock,
  FileText,
  HardDrive,
  Network,
  CheckCircle,
  User,
  Eye,
  TrendingUp,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
  AreaChart,
  Area,
} from 'recharts';
import api from '../api/client';
import { PageTransition, MotionCard, LoadingSkeleton, ErrorState, RiskBadge } from '../components/ui/EnterpriseUI';
import { getDisplayName, type DirectoryUser } from '../utils/userDirectory';
import './Detection.css';

interface DetectionData {
  model_online: boolean;
  total_alerts: number;
}

interface UserProfilePayload {
  user: {
    id: number;
    username: string;
    email: string;
    department: string;
    role: string;
  };
  risk: {
    current_score: number;
    severity: string;
    anomaly_score: number;
    behavioral_drift: number;
  };
  baseline: {
    typical_login_time: string;
    typical_files_day: number;
    typical_transfer_mb: number;
    typical_sensitive_files: number;
    current_files_today: number;
    current_transfer_today: number;
    current_login_time: string;
    current_sensitive_files: number;
  };
  recent_activity: Array<{
    id: number;
    event_type: string;
    timestamp: string;
    details?: string;
    risk_score: number;
  }>;
  alerts: Array<{
    id: number;
    risk_score: number;
    severity: string;
    description: string;
    created_at: string;
  }>;
  risk_factors: string[];
}

export default function DetectionPage() {
  const [statusData, setStatusData] = useState<DetectionData | null>(null);
  const [users, setUsers] = useState<DirectoryUser[]>([]);
  const [selectedUser, setSelectedUser] = useState<string>('U102');
  const [profile, setProfile] = useState<UserProfilePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.get('/detection/status').catch(() => ({ data: { model_online: true, total_alerts: 0 } })),
      api.get('/users/').catch(() => ({ data: [] })),
    ])
      .then(([detRes, usersRes]) => {
        setStatusData(detRes.data);
        if (Array.isArray(usersRes.data)) {
          const staff = usersRes.data.filter((u: DirectoryUser) => !u.is_admin && u.username !== 'soc_analyst');
          setUsers(staff);
          if (staff.length > 0 && !staff.some((u: DirectoryUser) => u.username === 'U102')) {
            setSelectedUser(staff[0].username);
          }
        }
      })
      .catch(() => setError('Unable to load detection engine telemetry.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedUser) return;
    setProfileLoading(true);
    api
      .get(`/users/${selectedUser}/profile`)
      .then((res) => setProfile(res.data))
      .catch(() => setProfile(null))
      .finally(() => setProfileLoading(false));
  }, [selectedUser]);

  const featureVector = [
    { name: 'Login Hour Anomaly', icon: Clock, normal: '09:00 - 18:00', weight: '20%', desc: 'Measures deviation from standard working hours window' },
    { name: 'File Query Volume', icon: FileText, normal: '20 - 60 files/day', weight: '25%', desc: 'Identifies mass enumeration and directory harvesting spikes' },
    { name: 'Sensitive File Access', icon: ShieldCheck, normal: '0 - 2 files/day', weight: '30%', desc: 'Monitors classified Project Zenith and core IP document reads' },
    { name: 'USB Device Mounting', icon: HardDrive, normal: '0 mounts/day', weight: '15%', desc: 'Intercepts unauthorized mass storage hardware connections' },
    { name: 'Data Egress Volume', icon: Network, normal: '< 50 MB/day', weight: '10%', desc: 'Calculates bulk outbound transfer payloads to external drives' },
  ];

  // Normal vs Abnormal comparison data
  const comparisonData = useMemo(() => {
    if (!profile) return [];
    const b = profile.baseline;
    return [
      {
        metric: 'Files Accessed',
        Baseline: b.typical_files_day || 25,
        Observed: b.current_files_today || 0,
      },
      {
        metric: 'Sensitive Files',
        Baseline: Math.max(b.typical_sensitive_files, 1),
        Observed: b.current_sensitive_files || 0,
      },
      {
        metric: 'Transfer (MB)',
        Baseline: b.typical_transfer_mb || 20,
        Observed: b.current_transfer_today || 0,
      },
    ];
  }, [profile]);

  // Peer-group behavioural fingerprint radar
  const radarData = useMemo(() => {
    if (!profile) return [];
    const b = profile.baseline;
    const fileRatio = Math.min(100, Math.round(((b.current_files_today || 5) / Math.max(b.typical_files_day, 1)) * 25));
    const sensRatio = Math.min(100, (b.current_sensitive_files || 0) * 20);
    const transferRatio = Math.min(100, Math.round(((b.current_transfer_today || 5) / Math.max(b.typical_transfer_mb, 1)) * 12));
    const offHoursScore = b.current_login_time !== b.typical_login_time ? 78 : 20;
    const driftScore = Math.min(100, Math.round((profile.risk.behavioral_drift || 0.15) * 100));

    return [
      { dimension: 'File Volume', Employee: fileRatio, PeerGroup: 28 },
      { dimension: 'Sensitive IP', Employee: sensRatio, PeerGroup: 12 },
      { dimension: 'Data Egress', Employee: transferRatio, PeerGroup: 22 },
      { dimension: 'Login Timing', Employee: offHoursScore, PeerGroup: 18 },
      { dimension: 'Drift Index', Employee: driftScore, PeerGroup: 15 },
    ];
  }, [profile]);

  // Activity frequency & risk trend from recent_activity
  const activityTrend = useMemo(() => {
    const acts = profile?.recent_activity || [];
    if (acts.length === 0) {
      return [
        { label: '09:00', risk: 10, events: 2 },
        { label: '11:00', risk: 12, events: 4 },
        { label: '14:00', risk: 15, events: 3 },
        { label: '17:00', risk: 14, events: 2 },
      ];
    }
    return acts
      .slice(0, 10)
      .reverse()
      .map((a, idx) => ({
        label: a.timestamp ? new Date(a.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : `E${idx + 1}`,
        risk: Math.round(a.risk_score || 10),
        events: 1,
      }));
  }, [profile]);

  if (loading) {
    return <LoadingSkeleton cards={3} rows={4} />;
  }

  if (error) {
    return <ErrorState message={error} />;
  }

  const driftPct = Math.round((profile?.risk.behavioral_drift || 0) * 100);

  return (
    <PageTransition className="detection-root">
      {/* ── Page Header ─────────────────────────────────────────────── */}
      <header className="page-header">
        <div className="page-header-text">
          <h1>User Behaviour Analytics &amp; Detection Engine</h1>
          <p>
            Employee behavioural fingerprints, peer-group baseline comparisons, drift scoring, and Isolation Forest ML pipeline.
          </p>
        </div>
        <div className="uba-header-controls">
          <div className="uba-user-select-wrap">
            <User size={14} className="text-muted" />
            <label htmlFor="uba-emp-select" className="sr-only">Select Employee</label>
            <select
              id="uba-emp-select"
              className="uba-select"
              value={selectedUser}
              onChange={(e) => setSelectedUser(e.target.value)}
            >
              {users.map((u) => (
                <option key={u.username} value={u.username}>
                  {u.username} — {getDisplayName(u.username)}
                </option>
              ))}
            </select>
          </div>
          <Link to={`/users/${selectedUser}`} className="btn btn-primary btn-sm">
            <Eye size={14} />
            <span>Full Profile</span>
          </Link>
        </div>
      </header>

      {/* ── Top Summary Strip ───────────────────────────────────────── */}
      <div className="detection-kpi-grid">
        <MotionCard className="detection-metric-card" delay={0.02}>
          <div className="metric-icon-wrap" style={{ background: '#EFF6FF', color: 'var(--primary)' }}>
            <TrendingUp size={20} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Behavioural Drift Score</span>
            <strong className="metric-val text-mono">
              {profileLoading ? '...' : `${driftPct}%`}
            </strong>
            <span className="metric-sub text-muted">
              {driftPct >= 50 ? 'High deviation from peer baseline' : 'Within expected operational variance'}
            </span>
          </div>
        </MotionCard>

        <MotionCard className="detection-metric-card" delay={0.05}>
          <div className="metric-icon-wrap" style={{ background: '#FEF3C7', color: 'var(--warning)' }}>
            <AlertTriangle size={20} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Active System Alerts</span>
            <strong className="metric-val text-mono">{statusData?.total_alerts ?? 0}</strong>
            <span className="metric-sub text-muted">Isolation Forest + Risk Fusion</span>
          </div>
        </MotionCard>

        <MotionCard className="detection-metric-card" delay={0.08}>
          <div className="metric-icon-wrap" style={{ background: '#F0FDF4', color: 'var(--success)' }}>
            <CheckCircle size={20} />
          </div>
          <div className="metric-info">
            <span className="metric-label">ML Engine Status</span>
            <strong className="metric-val">
              {statusData?.model_online ? 'Online · 200 Trees' : 'Standby'}
            </strong>
            <span className="metric-sub text-muted">Unsupervised Anomaly Scoring</span>
          </div>
        </MotionCard>
      </div>

      {/* ── Employee Behavioural Fingerprint & Comparison ───────────── */}
      {profile && (
        <div className="uba-analytics-grid">
          {/* Peer-Group Comparison Radar */}
          <MotionCard delay={0.1}>
            <div className="card-header uba-card-head-flex">
              <div>
                <h2 className="card-title">
                  Behavioural Fingerprint: {profile.user.username} ({getDisplayName(profile.user.username)})
                </h2>
                <p className="card-subtitle">
                  {profile.user.department} · Peer-group comparison across 5 behavioural dimensions
                </p>
              </div>
              <RiskBadge severity={profile.risk.severity} score={Math.round(profile.risk.current_score)} />
            </div>

            <div className="uba-chart-pad">
              <ResponsiveContainer width="100%" height={260}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#E2E8F0" />
                  <PolarAngleAxis dataKey="dimension" tick={{ fontSize: 11, fill: '#475569' }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10, fill: '#94A3B8' }} />
                  <Radar
                    name={profile.user.username}
                    dataKey="Employee"
                    stroke="#2563EB"
                    fill="#2563EB"
                    fillOpacity={0.22}
                  />
                  <Radar
                    name="Peer Group Baseline"
                    dataKey="PeerGroup"
                    stroke="#16A34A"
                    fill="#16A34A"
                    fillOpacity={0.12}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </MotionCard>

          {/* Normal vs Abnormal Activity Comparison */}
          <MotionCard delay={0.14}>
            <div className="card-header uba-card-head-flex">
              <div>
                <h2 className="card-title">Normal vs. Observed Activity</h2>
                <p className="card-subtitle">
                  Login window: Typical <strong>{profile.baseline.typical_login_time}</strong> vs. Observed{' '}
                  <strong>{profile.baseline.current_login_time}</strong>
                </p>
              </div>
              <span className="badge badge-info">LIVE PROFILE</span>
            </div>

            <div className="uba-chart-pad">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={comparisonData} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                  <XAxis dataKey="metric" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Baseline" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Observed" fill="#2563EB" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </MotionCard>
        </div>
      )}

      {/* ── Behavioural Trend Timeline & Anomaly History ────────────── */}
      {profile && (
        <div className="uba-analytics-grid">
          <MotionCard delay={0.16}>
            <div className="card-header">
              <h2 className="card-title">Behavioural Risk Trend Timeline</h2>
              <p className="card-subtitle">
                Chronological risk progression across recent recorded events for {profile.user.username}
              </p>
            </div>
            <div className="uba-chart-pad">
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={activityTrend} margin={{ top: 10, right: 16, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="ubaTrendGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#DC2626" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#DC2626" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Area type="monotone" dataKey="risk" stroke="#DC2626" strokeWidth={2} fill="url(#ubaTrendGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </MotionCard>

          <MotionCard delay={0.18}>
            <div className="card-header uba-card-head-flex">
              <div>
                <h2 className="card-title">Anomaly Detection History</h2>
                <p className="card-subtitle">Explained behavioural triggers for {profile.user.username}</p>
              </div>
              <span className="badge badge-neutral">{profile.risk_factors.length} indicators</span>
            </div>
            <div className="uba-factors-body">
              {profile.risk_factors.length === 0 ? (
                <div className="empty-state" style={{ padding: '28px 16px' }}>
                  <CheckCircle size={22} style={{ color: 'var(--success)', marginBottom: 6 }} />
                  <p style={{ margin: 0 }}>
                    No anomalous behavioural deviations detected for {profile.user.username}.
                  </p>
                </div>
              ) : (
                <ul className="uba-factor-list">
                  {profile.risk_factors.map((rf, idx) => (
                    <li key={idx} className="uba-factor-item">
                      <AlertTriangle size={14} className="text-danger" style={{ flexShrink: 0 }} />
                      <span>{rf}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </MotionCard>
        </div>
      )}

      {/* ── 5-Stage ML Detection Pipeline ───────────────────────────── */}
      <MotionCard delay={0.2}>
        <div className="card-header">
          <h2 className="card-title">Detection &amp; Scoring Pipeline</h2>
          <p className="card-subtitle">
            End-to-end workflow from telemetry ingestion to explainable SOC alerts.
          </p>
        </div>

        <div className="pipeline-flow-grid">
          {[
            { step: '01', title: 'Telemetry Ingestion', desc: 'Real-time normalization of login events, file reads, and USB insertions.', icon: Activity },
            { step: '02', title: 'Feature Extraction', desc: 'Extraction of rolling volumetric, temporal, and clearance-boundary metrics.', icon: Layers },
            { step: '03', title: 'Isolation Forest ML', desc: 'Tree-based anomaly scoring isolating high-dimensional outliers.', icon: Cpu },
            { step: '04', title: 'Risk Fusion Engine', desc: 'Multi-factor risk synthesis weighted by asset criticality.', icon: ShieldCheck },
            { step: '05', title: 'Incident Prioritization', desc: 'Alert triage with explainable root-cause evidence for analysts.', icon: AlertTriangle },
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
      </MotionCard>

      {/* ── Feature Vector Baseline Table ───────────────────────────── */}
      <MotionCard delay={0.22}>
        <div className="card-header">
          <h2 className="card-title">Feature Vector &amp; Baseline Thresholds</h2>
          <p className="card-subtitle">
            Core dimensions evaluated for every employee to detect behavioural anomalies.
          </p>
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
      </MotionCard>
    </PageTransition>
  );
}
