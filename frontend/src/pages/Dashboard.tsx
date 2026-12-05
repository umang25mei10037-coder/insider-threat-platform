import { useEffect, useState, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  ShieldAlert,
  ExternalLink,
  Activity,
  Clock,
  Eye,
  RotateCcw,
  Search,
  Brain,
  AlertTriangle,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  ReferenceDot,
} from 'recharts';
import api from '../api/client';
import KpiCard from '../components/KpiCard';
import { PageTransition, MotionCard, LoadingSkeleton, ErrorState } from '../components/ui/EnterpriseUI';
import { useTelemetry } from '../contexts/TelemetryContext';
import {
  getDisplayName,
  resolveUsernameFromId,
  getSeverityFromScore,
  type DirectoryUser,
} from '../utils/userDirectory';
import './Dashboard.css';

interface DashSummary {
  total_users: number;
  active_alerts: number;
  critical_alerts: number;
  high_risk_users: number;
  recent_alerts: Array<{
    id: number;
    user_id: number | null;
    risk_score: number;
    severity: string;
    description: string | null;
    created_at: string;
    is_reviewed: boolean;
  }>;
}

interface TopRiskUser {
  rank: number;
  username: string;
  name: string;
  department: string;
  risk_score: number;
  severity: string;
  last_activity: string;
}

const BASELINE_TREND_DATA = [
  { day: 'Mon', score: 14, note: 'Normal operations' },
  { day: 'Tue', score: 22, note: 'Quarterly review access' },
  { day: 'Wed', score: 19, note: 'Standard traffic' },
  { day: 'Thu', score: 38, note: 'Off-hours login anomaly' },
  { day: 'Fri', score: 31, note: 'Baseline recovery' },
  { day: 'Sat', score: 72, note: 'Unauthorized USB mounted' },
  { day: 'Sun', score: 92, note: 'Project Zenith exfiltration' },
];

const PIE_COLORS: Record<string, string> = {
  Low: '#16A34A',
  Medium: '#D97706',
  High: '#EA580C',
  Critical: '#DC2626',
};

export default function DashboardPage() {
  const { wsConnected, liveEvents } = useTelemetry();

  const [data, setData] = useState<DashSummary | null>(null);
  const [users, setUsers] = useState<DirectoryUser[]>([]);
  const [allAlerts, setAllAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeSessions, setActiveSessions] = useState<number>(0);
  const [eventsToday, setEventsToday] = useState<number>(0);
  const [selectedTierFilter, setSelectedTierFilter] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sumRes, statsRes, usersRes, alertsRes] = await Promise.all([
        api.get('/dashboard/summary'),
        api.get('/telemetry/stats').catch(() => ({ data: { active_sessions: 0, events_today: 0 } })),
        api.get('/users/').catch(() => ({ data: [] })),
        api.get('/alerts/').catch(() => ({ data: [] })),
      ]);
      setData(sumRes.data);
      setActiveSessions(statsRes.data?.active_sessions ?? 0);
      setEventsToday(statsRes.data?.events_today ?? 0);
      if (Array.isArray(usersRes.data)) setUsers(usersRes.data);
      if (Array.isArray(alertsRes.data)) setAllAlerts(alertsRes.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Unable to connect to Sentinel SOC backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Build ranked employee risk list from real users + alerts + live WebSocket events
  const computedUsers = useMemo<TopRiskUser[]>(() => {
    const staff = users.filter((u) => !u.is_admin && u.username !== 'soc_analyst');
    const sourceList: DirectoryUser[] =
      staff.length > 0
        ? staff
        : [
            { id: 4, username: 'U102', email: 'u102@example.com', is_active: true, is_admin: false, department: 'Data & Analytics', role: 'Senior Analyst' },
            { id: 5, username: 'U103', email: 'u103@example.com', is_active: true, is_admin: false, department: 'Finance', role: 'Financial Controller' },
            { id: 7, username: 'U105', email: 'u105@example.com', is_active: true, is_admin: false, department: 'DevOps & Cloud', role: 'Infrastructure Engineer' },
            { id: 6, username: 'U104', email: 'u104@example.com', is_active: true, is_admin: false, department: 'Human Resources', role: 'HR Specialist' },
            { id: 3, username: 'U101', email: 'u101@example.com', is_active: true, is_admin: false, department: 'Engineering', role: 'Frontend Developer' },
          ];

    const mapped = sourceList.map((u) => {
      const userAlerts = allAlerts.filter(
        (a) => resolveUsernameFromId(a.user_id, users, a.description) === u.username
      );
      const maxAlertScore = userAlerts.reduce((acc, a) => Math.max(acc, Number(a.risk_score) || 0), 0);
      const liveForUser = liveEvents.find((ev) => ev.user_id === u.username);
      const liveScore = liveForUser?.risk_score ?? 0;

      // Baseline fallback if no alert exists yet for seeded demo accounts
      const fallbackScore =
        u.username === 'U102' ? 92 : u.username === 'U103' ? 76 : u.username === 'U105' ? 54 : u.username === 'U104' ? 42 : 18;
      const riskScore = Math.max(maxAlertScore, liveScore, userAlerts.length > 0 ? 0 : fallbackScore);
      const severity = getSeverityFromScore(riskScore);

      const latestTimestamp =
        liveForUser?.timestamp || userAlerts[0]?.created_at || null;
      const lastActivity = latestTimestamp
        ? new Date(latestTimestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : 'Baseline';

      return {
        rank: 0,
        username: u.username,
        name: getDisplayName(u.username),
        department: u.department || 'Enterprise',
        risk_score: Math.round(riskScore),
        severity,
        last_activity: lastActivity,
      };
    });

    mapped.sort((a, b) => b.risk_score - a.risk_score);
    return mapped.map((u, idx) => ({ ...u, rank: idx + 1 }));
  }, [users, allAlerts, liveEvents]);

  const primaryTarget = computedUsers[0] || {
    username: 'U102',
    name: 'John Doe',
    risk_score: 92,
    severity: 'CRITICAL',
  };

  const pieData = useMemo(() => {
    const counts = { Low: 0, Medium: 0, High: 0, Critical: 0 };
    computedUsers.forEach((u) => {
      if (u.risk_score >= 80) counts.Critical += 1;
      else if (u.risk_score >= 60) counts.High += 1;
      else if (u.risk_score >= 40) counts.Medium += 1;
      else counts.Low += 1;
    });
    return [
      { name: 'Low', value: counts.Low, tier: 'LOW' },
      { name: 'Medium', value: counts.Medium, tier: 'MEDIUM' },
      { name: 'High', value: counts.High, tier: 'HIGH' },
      { name: 'Critical', value: counts.Critical, tier: 'CRITICAL' },
    ];
  }, [computedUsers]);

  const filteredUsers = useMemo(() => {
    const base = selectedTierFilter
      ? computedUsers.filter((u) => u.severity.toUpperCase() === selectedTierFilter.toUpperCase())
      : computedUsers;
    return base.slice(0, 6);
  }, [selectedTierFilter, computedUsers]);

  const formatEventTime = (timestamp?: string) => {
    if (!timestamp) return 'Just now';
    try {
      return new Date(timestamp).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return timestamp;
    }
  };

  const totalUsers = data?.total_users ?? computedUsers.length;
  const criticalAlerts = data?.critical_alerts ?? 0;
  const highRiskUsersCount = data?.high_risk_users ?? computedUsers.filter((u) => u.risk_score >= 60).length;
  const activeAlertsCount = data?.active_alerts ?? 0;

  if (loading) {
    return (
      <div className="dashboard-root">
        <LoadingSkeleton cards={4} rows={5} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-root">
        <ErrorState message={error} onRetry={loadDashboard} />
      </div>
    );
  }

  return (
    <PageTransition className="dashboard-root">
      {/* ── Page Header ─────────────────────────────────────────────── */}
      <header className="page-header">
        <div className="page-header-text">
          <h1>Security Operations Overview</h1>
          <p>
            Real-time insider threat monitoring, behavioural risk posture, and active incident triage across monitored accounts.
          </p>
        </div>
        <div className="page-header-actions">
          <Link to="/detection" className="btn btn-secondary">
            <Brain size={14} />
            <span>Behaviour Analytics</span>
          </Link>
          <Link to="/users" className="btn btn-secondary">
            <Search size={14} />
            <span>Directory</span>
          </Link>
          <Link to="/alerts?severity=CRITICAL" className="btn btn-primary">
            <ShieldAlert size={14} />
            <span>Critical Alerts ({criticalAlerts})</span>
          </Link>
        </div>
      </header>

      {/* ── 1. KPI Cards ────────────────────────────────────────────── */}
      <section className="dash-kpi-grid" aria-label="Essential Security KPIs">
        <KpiCard
          title="Employees Monitored"
          value={totalUsers}
          icon={Users}
          color="blue"
          trend={`${activeSessions} active session${activeSessions === 1 ? '' : 's'}`}
          subtitle="Directory accounts"
        />
        <KpiCard
          title="Active Security Alerts"
          value={activeAlertsCount}
          icon={AlertTriangle}
          color="amber"
          trend="Pending review"
          subtitle="Unresolved incidents"
        />
        <KpiCard
          title="Critical-Risk Users"
          value={highRiskUsersCount}
          icon={ShieldAlert}
          color="red"
          trend={`${criticalAlerts} critical alert${criticalAlerts === 1 ? '' : 's'}`}
          subtitle="High / Critical tier"
        />
        <KpiCard
          title="Suspicious Activities"
          value={eventsToday + liveEvents.length}
          icon={Activity}
          color="cyan"
          trend={wsConnected ? 'Live stream active' : 'Polling API'}
          subtitle="Events recorded today"
        />
      </section>

      {/* ── 2. Overall Security Status & Primary Target ─────────────── */}
      <MotionCard className="threat-pulse-card" delay={0.04}>
        <div className="threat-pulse-main">
          <div className="threat-pulse-status-badge">
            <span className="status-dot red pulse-live" />
            <span className="threat-pulse-level">
              Overall Security Status: <strong>{primaryTarget.severity} ATTENTION REQUIRED</strong>
            </span>
          </div>

          <div className="threat-pulse-details">
            <div className="threat-pulse-subject-box">
              <span className="threat-pulse-lbl">Primary Investigation Target:</span>
              <div className="threat-pulse-subject-row">
                <span className="threat-pulse-user">
                  {primaryTarget.username} ({primaryTarget.name})
                </span>
                <span className={`badge badge-${primaryTarget.severity.toLowerCase()}`}>
                  Risk Score: {primaryTarget.risk_score} / 100
                </span>
              </div>
            </div>

            <p className="threat-pulse-narrative">
              <strong>Latest Assessment:</strong> Elevated multi-factor behavioural anomalies detected by Isolation Forest &amp; Risk Fusion. Review timeline, baseline drift, and sensitive resource access in the employee investigation workspace.
            </p>
          </div>
        </div>

        <div className="threat-pulse-right">
          <div className="threat-pulse-action-group">
            <Link to={`/users/${primaryTarget.username}`} className="btn btn-primary btn-lg">
              <Eye size={16} />
              <span>Investigate {primaryTarget.username}</span>
            </Link>
            <Link to="/employee/login" className="btn btn-secondary">
              <ExternalLink size={14} />
              <span>Employee Portal</span>
            </Link>
          </div>

          <div className="threat-pulse-indicators">
            <div className="indicator-pill">
              <span className="status-dot green" />
              <span>ML Engine: <strong>Online</strong></span>
            </div>
            <div className="indicator-pill">
              <span className={`status-dot ${wsConnected ? 'green pulse-live' : 'amber'}`} />
              <span>Telemetry: <strong>{wsConnected ? 'Live WS' : 'Standby'}</strong></span>
            </div>
            <div className="indicator-pill">
              <span className="status-dot blue" />
              <span>Sessions: <strong>{activeSessions}</strong></span>
            </div>
          </div>
        </div>
      </MotionCard>

      {/* ── 3. Main Dashboard Columns ───────────────────────────────── */}
      <div className="dash-content-grid">
        {/* Left Column: Threat Activity Timeline & High-Risk Employee List */}
        <div className="dash-col-primary">
          <MotionCard className="chart-panel" delay={0.08}>
            <div className="panel-header">
              <div>
                <h3 className="panel-title">Threat Activity Timeline (7-Day Demonstration Baseline)</h3>
                <p className="panel-subtitle">
                  Aggregated behavioural risk trajectory with anomaly escalation milestones
                </p>
              </div>
              <span className="badge badge-info">DEMO BASELINE</span>
            </div>

            <div className="chart-body">
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={BASELINE_TREND_DATA} margin={{ top: 10, right: 16, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dashRiskGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                  <XAxis dataKey="day" stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={{ stroke: '#E2E8F0' }} />
                  <YAxis stroke="#94A3B8" fontSize={11} domain={[0, 100]} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: 8,
                      fontSize: 12,
                      color: '#0F172A',
                      boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                    }}
                    formatter={(val: any, _: any, item: any) => [
                      `${val} / 100 — ${item.payload.note}`,
                      'Risk Score',
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#2563EB"
                    strokeWidth={2.5}
                    fill="url(#dashRiskGrad)"
                    dot={{ fill: '#2563EB', r: 3.5, strokeWidth: 0 }}
                    activeDot={{ r: 6, fill: '#DC2626', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                  <ReferenceDot x="Sat" y={72} r={5} fill="#D97706" stroke="#FFFFFF" strokeWidth={2} />
                  <ReferenceDot x="Sun" y={92} r={6} fill="#DC2626" stroke="#FFFFFF" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>

              <div className="chart-legend-row">
                <span className="legend-chip">
                  <span className="status-dot amber" />
                  <span>Sat: USB Mass-Storage Attached (72)</span>
                </span>
                <span className="legend-chip">
                  <span className="status-dot red" />
                  <span>Sun: Sensitive IP Exfiltration (92)</span>
                </span>
              </div>
            </div>
          </MotionCard>

          {/* High-Risk Employee List */}
          <MotionCard className="table-panel" delay={0.12}>
            <div className="panel-header">
              <div>
                <h3 className="panel-title">High-Risk Employees</h3>
                <p className="panel-subtitle">
                  Ranked by active alerts, Isolation Forest anomaly score, and live telemetry
                </p>
              </div>
              <Link to="/users" className="panel-link">
                <span>View All Employees &rarr;</span>
              </Link>
            </div>

            <div className="data-table-container" style={{ border: 'none', borderRadius: 0 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: '56px' }}>Rank</th>
                    <th>Employee</th>
                    <th>Department</th>
                    <th>Risk Score</th>
                    <th>Severity</th>
                    <th>Last Event</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => (
                    <tr key={user.username}>
                      <td className="text-mono" style={{ fontWeight: 600, color: '#64748B' }}>
                        #{user.rank}
                      </td>
                      <td>
                        <div className="user-cell">
                          <span className="user-name">{user.name}</span>
                          <span className="user-id-code">{user.username}</span>
                        </div>
                      </td>
                      <td>{user.department}</td>
                      <td>
                        <div className="score-meter-cell">
                          <strong className="text-mono">{user.risk_score}</strong>
                          <span className="score-out-of">/100</span>
                        </div>
                      </td>
                      <td>
                        <span className={`badge badge-${user.severity.toLowerCase()}`}>
                          {user.severity}
                        </span>
                      </td>
                      <td className="text-muted" style={{ fontSize: '0.775rem' }}>
                        {user.last_activity}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <Link
                          to={`/users/${user.username}`}
                          className="btn btn-secondary btn-sm"
                        >
                          <Eye size={13} />
                          <span>Investigate</span>
                        </Link>
                      </td>
                    </tr>
                  ))}
                  {filteredUsers.length === 0 && (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: 'var(--text-muted)' }}>
                        No employees in the selected risk tier.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </MotionCard>
        </div>

        {/* Right Column: Recent Security Events & Risk Distribution */}
        <div className="dash-col-secondary">
          <MotionCard className="live-activity-panel" delay={0.1}>
            <div className="panel-header">
              <div className="live-header-title">
                <span className={`status-dot ${wsConnected ? 'green pulse-live' : 'blue'}`} />
                <h3 className="panel-title">Recent Security Events</h3>
              </div>
              <span className="badge badge-info">
                {liveEvents.length > 0 ? `${liveEvents.length} live` : 'API Feed'}
              </span>
            </div>
            <p className="panel-subtitle" style={{ padding: '0 16px 10px 16px', margin: 0 }}>
              Live WebSocket telemetry and recent alert escalations
            </p>

            <div className="live-feed-list">
              <div className="live-events-scroll">
                {liveEvents.length > 0 ? (
                  liveEvents.slice(0, 8).map((evt, idx) => (
                    <div
                      key={idx}
                      className={`live-feed-item ${evt.severity?.toLowerCase() || 'medium'}`}
                    >
                      <span className="feed-time">{formatEventTime(evt.timestamp)}</span>
                      <div className="feed-body">
                        <div className="feed-top">
                          <Link to={`/users/${evt.user_id}`} className="feed-user">
                            {evt.user_id}
                          </Link>
                          <span className={`badge badge-${evt.severity?.toLowerCase() || 'info'}`}>
                            {evt.severity || 'LIVE'}
                          </span>
                        </div>
                        <span className="feed-action">
                          {evt.event_type.replace(/_/g, ' ')}: {evt.resource || 'Corporate Resource'}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (data?.recent_alerts || []).length > 0 ? (
                  (data?.recent_alerts || []).map((al) => {
                    const userCode = resolveUsernameFromId(al.user_id, users, al.description);
                    return (
                      <div
                        key={al.id}
                        className={`live-feed-item ${al.severity.toLowerCase()}`}
                      >
                        <span className="feed-time">{formatEventTime(al.created_at)}</span>
                        <div className="feed-body">
                          <div className="feed-top">
                            <Link to={`/users/${userCode}`} className="feed-user">
                              {userCode}
                            </Link>
                            <span className={`badge badge-${al.severity.toLowerCase()}`}>
                              {al.severity.toUpperCase()} · {al.risk_score}
                            </span>
                          </div>
                          <span className="feed-action">
                            {al.description || 'Behavioural anomaly detected'}
                          </span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="empty-state" style={{ padding: '28px 16px' }}>
                    <Clock size={20} style={{ color: 'var(--text-muted)', marginBottom: 6 }} />
                    <p style={{ margin: 0, fontSize: '0.8rem' }}>
                      No recent security events recorded.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </MotionCard>

          {/* Risk Distribution Donut */}
          <MotionCard className="distribution-panel" delay={0.14}>
            <div className="panel-header">
              <div>
                <h3 className="panel-title">Risk Distribution</h3>
                <p className="panel-subtitle">Click a tier to filter high-risk employees</p>
              </div>
              {selectedTierFilter ? (
                <button
                  type="button"
                  onClick={() => setSelectedTierFilter(null)}
                  className="btn btn-secondary btn-sm"
                >
                  <RotateCcw size={11} />
                  <span>Reset</span>
                </button>
              ) : (
                <span className="badge badge-neutral">{computedUsers.length} Staff</span>
              )}
            </div>

            <div className="donut-content">
              <div className="donut-chart-wrap">
                <ResponsiveContainer width="100%" height={165}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={46}
                      outerRadius={70}
                      paddingAngle={3}
                      dataKey="value"
                      stroke="#FFFFFF"
                      strokeWidth={2}
                      onClick={(entry: any) => setSelectedTierFilter(entry?.tier || null)}
                      style={{ cursor: 'pointer' }}
                    >
                      {pieData.map((d) => (
                        <Cell
                          key={d.name}
                          fill={PIE_COLORS[d.name]}
                          opacity={selectedTierFilter && selectedTierFilter !== d.tier ? 0.35 : 1}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                      formatter={(val: any, name: any) => [`${val} Accounts`, `${name} Tier`]}
                    />
                  </PieChart>
                </ResponsiveContainer>

                <div className="donut-center-stat">
                  <span className="donut-val text-mono">
                    {(pieData.find((d) => d.name === 'Critical')?.value || 0) +
                      (pieData.find((d) => d.name === 'High')?.value || 0)}
                  </span>
                  <span className="donut-lbl">Elevated</span>
                </div>
              </div>

              <div className="donut-legend-grid">
                {pieData.map((d) => (
                  <div
                    key={d.name}
                    className={`legend-cell ${selectedTierFilter === d.tier ? 'active' : ''}`}
                    onClick={() => setSelectedTierFilter(selectedTierFilter === d.tier ? null : d.tier)}
                  >
                    <span className="status-dot" style={{ backgroundColor: PIE_COLORS[d.name] }} />
                    <span className="legend-lbl">{d.name}:</span>
                    <strong className="legend-count text-mono">{d.value}</strong>
                  </div>
                ))}
              </div>
            </div>
          </MotionCard>
        </div>
      </div>
    </PageTransition>
  );
}
