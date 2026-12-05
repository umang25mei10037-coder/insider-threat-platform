import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  AlertTriangle,
  Activity,
  Printer,
  Eye,
  CheckCircle2,
  ShieldAlert,
  User,
  Clock,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts';
import api from '../api/client';
import KpiCard from '../components/KpiCard';
import { PageTransition, MotionCard, LoadingSkeleton, ErrorState, RiskBadge } from '../components/ui/EnterpriseUI';
import { getDisplayName, getSeverityFromScore, getRiskColor, type DirectoryUser } from '../utils/userDirectory';
import './Reports.css';

interface ReportData {
  generated_at: string;
  total_users: number;
  total_alerts: number;
  total_activities: number;
  risk_distribution: { low: number; medium: number; high: number; critical: number };
  top_risk_users: Array<{ user_id: number; username: string; risk_score: number; alert_count: number }>;
  alerts_by_severity: Record<string, number>;
  model_online: boolean;
}

const PIE_COLORS = ['#16A34A', '#D97706', '#EA580C', '#DC2626'];

export default function ReportsPage() {
  const [data, setData] = useState<ReportData | null>(null);
  const [users, setUsers] = useState<DirectoryUser[]>([]);
  const [selectedUser, setSelectedUser] = useState<string>('U102');
  const [userProfile, setUserProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.get('/reports/summary'),
      api.get('/users/').catch(() => ({ data: [] })),
    ])
      .then(([repRes, usersRes]) => {
        setData(repRes.data);
        if (Array.isArray(usersRes.data)) {
          const staff = usersRes.data.filter((u: DirectoryUser) => !u.is_admin && u.username !== 'soc_analyst');
          setUsers(staff);
          if (staff.length > 0 && !staff.some((u: DirectoryUser) => u.username === 'U102')) {
            setSelectedUser(staff[0].username);
          }
        }
      })
      .catch((err) => setError(err.response?.data?.detail || 'Unable to load risk assessment data.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedUser) return;
    api
      .get(`/users/${selectedUser}/profile`)
      .then((res) => setUserProfile(res.data))
      .catch(() => setUserProfile(null));
  }, [selectedUser]);

  const historicalRiskChanges = useMemo(() => {
    const acts: any[] = userProfile?.recent_activity || [];
    if (acts.length === 0) {
      return [
        { time: 'Baseline', score: userProfile?.risk?.current_score ?? 15 },
      ];
    }
    return acts
      .slice(0, 8)
      .reverse()
      .map((a, idx) => ({
        time: a.timestamp
          ? new Date(a.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : `T${idx + 1}`,
        score: Math.round(a.risk_score || 0),
      }));
  }, [userProfile]);

  if (loading) {
    return <LoadingSkeleton cards={4} rows={4} />;
  }

  if (error || !data) {
    return <ErrorState message={error || 'Unable to load risk assessment data.'} />;
  }

  const pieData = [
    { name: 'Low (0-39)', value: data.risk_distribution?.low ?? 0 },
    { name: 'Medium (40-59)', value: data.risk_distribution?.medium ?? 0 },
    { name: 'High (60-79)', value: data.risk_distribution?.high ?? 0 },
    { name: 'Critical (80-100)', value: data.risk_distribution?.critical ?? 0 },
  ];

  const severityData = Object.entries(data.alerts_by_severity || {}).map(([k, v]) => ({
    severity: k.toUpperCase(),
    count: v,
  }));

  const subjectRisk = Math.round(userProfile?.risk?.current_score ?? 0);
  const subjectSeverity = userProfile?.risk?.severity || getSeverityFromScore(subjectRisk);
  const subjectColor = getRiskColor(subjectSeverity);
  const anomalyPct = Math.round((userProfile?.risk?.anomaly_score ?? 0) * 100);
  const driftPct = Math.round((userProfile?.risk?.behavioral_drift ?? 0) * 100);

  return (
    <PageTransition className="reports-root">
      {/* ── Page Header ─────────────────────────────────────────────── */}
      <header className="page-header">
        <div className="page-header-text">
          <h1>Risk Assessment &amp; Investigation Posture</h1>
          <p>
            Multi-factor risk fusion scoring, behavioural drift contribution, historical risk changes, and organizational threat posture.
          </p>
        </div>
        <div className="reports-header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => window.print()}
          >
            <Printer size={14} />
            <span>Print / Export PDF</span>
          </button>
        </div>
      </header>

      {/* ── Summary KPI Grid ────────────────────────────────────────── */}
      <div className="kpi-grid">
        <KpiCard
          title="Monitored Accounts"
          value={data.total_users}
          subtitle="Enterprise directory"
          trend="Calibrated baselines"
          icon={Users}
          color="blue"
        />
        <KpiCard
          title="Security Incidents"
          value={data.total_alerts}
          subtitle="Total alerts raised"
          trend={`${data.alerts_by_severity?.critical || 0} critical`}
          icon={AlertTriangle}
          color="red"
        />
        <KpiCard
          title="Telemetry Ingested"
          value={data.total_activities}
          subtitle="Normalized activity logs"
          trend="Audited stream"
          icon={Activity}
          color="green"
        />
        <KpiCard
          title="ML Risk Engine"
          value={data.model_online ? 'Online' : 'Standby'}
          subtitle="Isolation Forest + Fusion"
          trend="Scoring active"
          icon={CheckCircle2}
          color="blue"
        />
      </div>

      {/* ── Individual Employee Risk Investigation Panel ────────────── */}
      <MotionCard className="risk-subject-panel" delay={0.06}>
        <div className="card-header risk-subject-header">
          <div>
            <h2 className="card-title">Employee Risk Assessment Dossier</h2>
            <p className="card-subtitle">
              Inspect overall risk score, anomaly contribution, drift impact, and investigation status
            </p>
          </div>
          <div className="risk-subject-controls">
            <div className="uba-user-select-wrap">
              <User size={14} className="text-muted" />
              <select
                aria-label="Select employee for risk assessment"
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
              <Eye size={13} />
              <span>Open Full Investigation</span>
            </Link>
          </div>
        </div>

        {userProfile && (
          <div className="risk-dossier-body">
            {/* Left: Score & Explanation */}
            <div className="risk-dossier-summary">
              <div className="risk-score-hero" style={{ borderLeftColor: subjectColor }}>
                <div>
                  <span className="risk-hero-label">Overall Risk Score</span>
                  <div className="risk-hero-num-row">
                    <strong className="text-mono" style={{ color: subjectColor }}>
                      {subjectRisk}
                    </strong>
                    <span>/ 100</span>
                  </div>
                </div>
                <div className="risk-hero-meta">
                  <RiskBadge severity={subjectSeverity} />
                  <span className="risk-status-text">
                    {subjectRisk >= 80
                      ? 'Investigation: Critical Escalation'
                      : subjectRisk >= 60
                      ? 'Investigation: Active Review'
                      : subjectRisk >= 40
                      ? 'Investigation: Watchlist'
                      : 'Investigation: Nominal'}
                  </span>
                </div>
              </div>

              <div className="risk-emp-meta-grid">
                <div>
                  <span>Employee</span>
                  <strong>{userProfile.user.username} ({getDisplayName(userProfile.user.username)})</strong>
                </div>
                <div>
                  <span>Department</span>
                  <strong>{userProfile.user.department}</strong>
                </div>
                <div>
                  <span>Role</span>
                  <strong>{userProfile.user.role}</strong>
                </div>
                <div>
                  <span>Open Alerts</span>
                  <strong>{(userProfile.alerts || []).filter((a: any) => !a.is_reviewed).length}</strong>
                </div>
              </div>

              <div className="risk-contrib-bars">
                <h4>Risk Contribution Breakdown</h4>
                <div className="risk-bar-row">
                  <div className="risk-bar-top">
                    <span>Isolation Forest Anomaly Contribution</span>
                    <strong className="text-mono">{anomalyPct}%</strong>
                  </div>
                  <div className="risk-bar-track">
                    <div className="risk-bar-fill" style={{ width: `${Math.min(100, anomalyPct)}%`, background: '#2563EB' }} />
                  </div>
                </div>
                <div className="risk-bar-row">
                  <div className="risk-bar-top">
                    <span>Behavioural Drift Index</span>
                    <strong className="text-mono">{driftPct}%</strong>
                  </div>
                  <div className="risk-bar-track">
                    <div className="risk-bar-fill" style={{ width: `${Math.min(100, driftPct)}%`, background: '#D97706' }} />
                  </div>
                </div>
              </div>

              <div className="risk-explanation-box">
                <div className="risk-exp-head">
                  <ShieldAlert size={15} style={{ color: subjectColor }} />
                  <strong>Risk Explanation</strong>
                </div>
                {userProfile.risk_factors && userProfile.risk_factors.length > 0 ? (
                  <ul>
                    {userProfile.risk_factors.map((f: string, idx: number) => (
                      <li key={idx}>{f}</li>
                    ))}
                  </ul>
                ) : (
                  <p>
                    Account behaviour aligns with calibrated baseline thresholds. No high-risk indicators active.
                  </p>
                )}
              </div>
            </div>

            {/* Right: Historical Risk Changes & Suspicious Timeline */}
            <div className="risk-dossier-charts">
              <div className="risk-sub-card">
                <h4>Historical Risk Score Changes</h4>
                <ResponsiveContainer width="100%" height={190}>
                  <LineChart data={historicalRiskChanges} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                    <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke={subjectColor}
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: subjectColor }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="risk-sub-card">
                <h4>Suspicious Activity Timeline</h4>
                <div className="risk-mini-timeline">
                  {(userProfile.recent_activity || []).slice(0, 5).map((act: any) => (
                    <div key={act.id} className="risk-tl-item">
                      <Clock size={13} className="text-muted" />
                      <div className="risk-tl-info">
                        <strong>{act.event_type.replace(/_/g, ' ')}</strong>
                        <span>{act.details || 'Telemetry recorded'}</span>
                      </div>
                      <span className="text-mono risk-tl-score" style={{ color: getRiskColor(act.risk_score || 0) }}>
                        {Math.round(act.risk_score || 0)}
                      </span>
                    </div>
                  ))}
                  {(!userProfile.recent_activity || userProfile.recent_activity.length === 0) && (
                    <p className="text-muted" style={{ fontSize: '0.8rem', margin: 0 }}>
                      No recent activity events recorded for this user.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </MotionCard>

      {/* ── Visual Threat Breakdown Grid ────────────────────────────── */}
      <div className="reports-charts-grid">
        <MotionCard delay={0.1}>
          <div className="card-header">
            <h2 className="card-title">Incidents by Severity Tier</h2>
            <p className="card-subtitle">Volume of alerts flagged across severity classifications.</p>
          </div>
          <div style={{ height: 230, padding: '12px 16px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={severityData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="severity" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </MotionCard>

        <MotionCard delay={0.14}>
          <div className="card-header">
            <h2 className="card-title">Employee Risk Distribution</h2>
            <p className="card-subtitle">Classification spread across monitored enterprise workforce.</p>
          </div>
          <div style={{ height: 185, display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: 8 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={74}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="reports-chart-legend">
            {pieData.map((item, idx) => (
              <div key={item.name} className="legend-item">
                <span className="legend-dot" style={{ backgroundColor: PIE_COLORS[idx] }} />
                <span>
                  {item.name}: <strong>{item.value}</strong>
                </span>
              </div>
            ))}
          </div>
        </MotionCard>
      </div>

      {/* ── Priority Risk Accounts ───────────────────────────────────── */}
      <MotionCard delay={0.18}>
        <div className="card-header">
          <h2 className="card-title">Prioritized High-Risk Employees</h2>
          <p className="card-subtitle">
            Staff members with highest compound risk scores requiring SOC review.
          </p>
        </div>

        <div className="data-table-container" style={{ border: 'none', borderRadius: 0 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '120px' }}>User ID</th>
                <th>Employee Name</th>
                <th style={{ width: '160px' }}>Risk Score</th>
                <th style={{ width: '140px' }}>Active Alerts</th>
                <th style={{ width: '130px', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {data.top_risk_users.map((user) => {
                const isCrit = user.risk_score >= 80;
                return (
                  <tr key={user.user_id} className={isCrit ? 'row-highlight-danger' : ''}>
                    <td>
                      <strong className="text-mono" style={{ color: 'var(--text-primary)' }}>
                        {user.username}
                      </strong>
                    </td>
                    <td>
                      <span style={{ fontWeight: 600 }}>{getDisplayName(user.username)}</span>
                    </td>
                    <td>
                      <RiskBadge severity={getSeverityFromScore(user.risk_score)} score={Math.round(user.risk_score)} />
                    </td>
                    <td>
                      <span className={`badge ${user.alert_count > 0 ? 'badge-critical' : 'badge-low'}`}>
                        {user.alert_count} Incident{user.alert_count !== 1 ? 's' : ''}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <Link to={`/users/${user.username}`} className="btn btn-primary btn-sm">
                        <Eye size={12} />
                        <span>Investigate</span>
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </MotionCard>
    </PageTransition>
  );
}
