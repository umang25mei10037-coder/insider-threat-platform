import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Users, ShieldAlert, ExternalLink,
  Activity, Clock, Eye, RotateCcw, Search
} from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, ReferenceDot
} from 'recharts';
import api from '../api/client';
import KpiCard from '../components/KpiCard';
import { useTelemetry } from '../contexts/TelemetryContext';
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
  trend: 'up' | 'down' | 'same';
  last_activity: string;
}

const RISK_TREND_DATA = [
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
  const [loading, setLoading] = useState(true);

  // Active sessions and events volume
  const [activeSessions, setActiveSessions] = useState(1);
  const [eventsToday, setEventsToday] = useState(24);
  const [selectedTierFilter, setSelectedTierFilter] = useState<string | null>(null);

  // Threat Pulse State
  const [threatPulseRisk, setThreatPulseRisk] = useState(92);
  const [threatPulseSeverity, setThreatPulseSeverity] = useState('CRITICAL');

  // Top Risk Users list
  const [topUsers, setTopUsers] = useState<TopRiskUser[]>([
    { rank: 1, username: 'U102', name: 'John Doe', department: 'Data & Analytics', risk_score: 92, severity: 'CRITICAL', trend: 'up', last_activity: '02:41:12' },
    { rank: 2, username: 'U103', name: 'Sarah Jenkins', department: 'Finance', risk_score: 76, severity: 'HIGH', trend: 'up', last_activity: '02:38:05' },
    { rank: 3, username: 'U105', name: 'David Kim', department: 'DevOps & Cloud', risk_score: 54, severity: 'MEDIUM', trend: 'same', last_activity: '01:15:30' },
    { rank: 4, username: 'U104', name: 'Marcus Brody', department: 'Human Resources', risk_score: 42, severity: 'MEDIUM', trend: 'down', last_activity: 'Yesterday' },
    { rank: 5, username: 'U101', name: 'Alice Vance', department: 'Engineering', risk_score: 28, severity: 'LOW', trend: 'down', last_activity: 'Yesterday' },
  ]);

  // Initial fetch
  useEffect(() => {
    api.get('/dashboard/summary')
      .then((r) => setData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));

    api.get('/telemetry/stats')
      .then((r) => {
        setActiveSessions(r.data.active_sessions || 1);
        setEventsToday(r.data.events_today || 24);
      })
      .catch(() => {});
  }, []);

  // Update threat pulse and top users when new live telemetry arrives
  useEffect(() => {
    if (liveEvents.length > 0) {
      const latest = liveEvents[0];
      if (latest.risk_score && latest.risk_score > 50) {
        if (latest.risk_score > threatPulseRisk) {
          setThreatPulseRisk(latest.risk_score);
          setThreatPulseSeverity(latest.severity || (latest.risk_score >= 80 ? 'CRITICAL' : 'HIGH'));
        }
        setTopUsers((prev: TopRiskUser[]) =>
          prev.map((u: TopRiskUser) =>
            u.username === latest.user_id
              ? { ...u, risk_score: latest.risk_score, severity: latest.severity || (latest.risk_score >= 80 ? 'CRITICAL' : 'HIGH'), trend: 'up' as const, last_activity: 'Just now' }
              : u
          ).sort((a: TopRiskUser, b: TopRiskUser) => b.risk_score - a.risk_score)
        );
      }
    }
  }, [liveEvents, threatPulseRisk]);

  const totalUsers = data?.total_users || 11;
  const criticalCount = 3;
  const highRiskCount = 2;
  const mediumCount = 2;
  const lowCount = 4;

  const pieData = [
    { name: 'Low', value: lowCount, tier: 'LOW' },
    { name: 'Medium', value: mediumCount, tier: 'MEDIUM' },
    { name: 'High', value: highRiskCount, tier: 'HIGH' },
    { name: 'Critical', value: criticalCount, tier: 'CRITICAL' },
  ];

  const filteredUsers = useMemo(() => {
    if (!selectedTierFilter) return topUsers;
    return topUsers.filter(u => u.severity.toUpperCase() === selectedTierFilter.toUpperCase());
  }, [selectedTierFilter, topUsers]);

  const formatEventTime = (timestamp?: string) => {
    if (!timestamp) return 'Just now';
    try {
      const d = new Date(timestamp);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch {
      return timestamp;
    }
  };

  if (loading) {
    return (
      <div className="dash-skeleton-wrap">
        <div className="skeleton skeleton-title" />
        <div className="dash-kpi-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton skeleton-card" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-root">
      {/* ── Page Header Standard ────────────────────────────────────── */}
      <header className="page-header">
        <div className="page-header-text">
          <h1>Command Center</h1>
          <p>Monitor current security activity and investigate unusual behavior across company accounts.</p>
        </div>
        <div className="page-header-actions">
          <Link to="/users" className="btn btn-secondary">
            <Search size={14} />
            <span>Search Employees</span>
          </Link>
          <Link to="/alerts?severity=CRITICAL" className="btn btn-primary">
            <ShieldAlert size={14} />
            <span>View Critical Alerts ({criticalCount})</span>
          </Link>
        </div>
      </header>

      {/* ── 1. KPI Cards (4 Focused Cards) ──────────────────────────── */}
      <section className="dash-kpi-grid" aria-label="Essential Security KPIs">
        <KpiCard
          title="Total Employees"
          value={totalUsers}
          icon={Users}
          color="blue"
          trend="11 monitored"
          subtitle="Monitored accounts"
        />
        <KpiCard
          title="Active Sessions"
          value={activeSessions}
          icon={Clock}
          color="cyan"
          trend="Live online"
          subtitle={`${eventsToday} events today`}
        />
        <KpiCard
          title="Open Alerts"
          value={data?.active_alerts || 12}
          icon={Activity}
          color="amber"
          trend="4 pending review"
          subtitle="Requires attention"
        />
        <KpiCard
          title="Critical Alerts"
          value={`0${criticalCount}`}
          icon={ShieldAlert}
          color="red"
          trend="Immediate action"
          subtitle="3 require immediate investigation"
        />
      </section>

      {/* ── 2. Threat Pulse Section ─────────────────────────────────── */}
      <section className="threat-pulse-card" aria-label="System Threat Pulse">
        <div className="threat-pulse-main">
          <div className="threat-pulse-status-badge">
            <span className="status-dot red pulse-live" />
            <span className="threat-pulse-level">Security Status: <strong>{threatPulseSeverity} ATTENTION REQUIRED</strong></span>
          </div>

          <div className="threat-pulse-details">
            <div className="threat-pulse-subject-box">
              <span className="threat-pulse-lbl">Primary Investigation Target:</span>
              <div className="threat-pulse-subject-row">
                <span className="threat-pulse-user">U102 (John Doe)</span>
                <span className="badge badge-critical">Risk Score: {threatPulseRisk} / 100</span>
              </div>
            </div>

            <p className="threat-pulse-narrative">
              <strong>Escalation Summary:</strong> Multi-factor insider threat pattern confirmed. Off-hours login (02:37 AM) followed by mass file access (347 files), access to <code>Project Zenith</code> blueprints, and high-volume USB external storage egress.
            </p>
          </div>
        </div>

        <div className="threat-pulse-right">
          <div className="threat-pulse-action-group">
            <Link to="/users/U102" className="btn btn-primary btn-lg">
              <Eye size={16} />
              <span>Investigate U102</span>
            </Link>
            <Link to="/employee/login" className="btn btn-secondary">
              <ExternalLink size={14} />
              <span>Open Employee Portal</span>
            </Link>
          </div>

          {/* Simple Clean Status Indicators */}
          <div className="threat-pulse-indicators">
            <div className="indicator-pill">
              <span className="status-dot green" />
              <span>System: <strong>Healthy</strong></span>
            </div>
            <div className="indicator-pill">
              <span className="status-dot green pulse-live" />
              <span>Monitoring: <strong>Live</strong></span>
            </div>
            <div className="indicator-pill">
              <span className="status-dot blue" />
              <span>Telemetry: <strong>{wsConnected ? 'Receiving' : 'Connected'}</strong></span>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. Main Dashboard Columns ──────────────────────────────── */}
      <div className="dash-content-grid">
        {/* Left Column: Trajectory Chart & Top At-Risk Users */}
        <div className="dash-col-primary">
          {/* 7-Day Threat Trajectory */}
          <div className="panel-card chart-panel">
            <div className="panel-header">
              <div>
                <h3 className="panel-title">7-Day Threat Trajectory & Anomaly Markers</h3>
                <p className="panel-subtitle">Aggregated behavior index with telemetry escalation milestones</p>
              </div>
              <div className="panel-badge-score">
                <span>Peak Score:</span>
                <strong className="text-danger text-mono">92/100</strong>
              </div>
            </div>

            <div className="chart-body">
              <ResponsiveContainer width="100%" height={210}>
                <LineChart data={RISK_TREND_DATA} margin={{ top: 10, right: 15, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                  <XAxis dataKey="day" stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={{ stroke: '#E2E8F0' }} />
                  <YAxis stroke="#94A3B8" fontSize={11} domain={[0, 100]} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: '#FFFFFF',
                      border: '1px solid #CBD5E1',
                      borderRadius: 6,
                      fontSize: 12,
                      color: '#0F172A',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.08)',
                    }}
                    formatter={(val: any, _: any, item: any) => [
                      `${val} / 100 — ${item.payload.note}`,
                      'Risk Score',
                    ]}
                  />
                  <Line
                    type="monotone"
                    dataKey="score"
                    stroke="#2563EB"
                    strokeWidth={2.5}
                    dot={{ fill: '#2563EB', r: 4, strokeWidth: 0 }}
                    activeDot={{ r: 6, fill: '#DC2626', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                  <ReferenceDot x="Sat" y={72} r={5} fill="#D97706" stroke="#FFFFFF" strokeWidth={2} />
                  <ReferenceDot x="Sun" y={92} r={6} fill="#DC2626" stroke="#FFFFFF" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>

              <div className="chart-legend-row">
                <span className="legend-chip">
                  <span className="status-dot amber" />
                  <span>Sat: USB Mass-Storage Attached (Risk: 72)</span>
                </span>
                <span className="legend-chip">
                  <span className="status-dot red" />
                  <span>Sun: Project Zenith Data Exfiltration (Risk: 92)</span>
                </span>
              </div>
            </div>
          </div>

          {/* Top At-Risk Employees Table */}
          <div className="panel-card table-panel">
            <div className="panel-header">
              <div>
                <h3 className="panel-title">Top At-Risk Employees</h3>
                <p className="panel-subtitle">Employees ranked by current Isolation Forest & Risk Fusion calculation</p>
              </div>
              <Link to="/users" className="panel-link">
                <span>View All 11 Accounts &rarr;</span>
              </Link>
            </div>

            <div className="data-table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: '60px' }}>Rank</th>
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
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column: Live Activity Stream & Risk Distribution */}
        <div className="dash-col-secondary">
          {/* Live Activity Stream Panel (Requirement 10) */}
          <div className="panel-card live-activity-panel">
            <div className="panel-header">
              <div className="live-header-title">
                <span className="status-dot green pulse-live" />
                <h3 className="panel-title">Live Activity</h3>
              </div>
              <span className="badge badge-info">
                {liveEvents.length > 0 ? `${liveEvents.length} live events` : 'Stream Active'}
              </span>
            </div>
            <p className="panel-subtitle" style={{ padding: '0 16px 10px 16px', margin: 0 }}>
              Chronological security telemetry received over WebSocket channel
            </p>

            <div className="live-feed-list">
              {liveEvents.length === 0 ? (
                // Sample baseline events when fresh
                <div className="live-events-scroll">
                  <div className="live-feed-item critical">
                    <span className="feed-time">10:42:30</span>
                    <div className="feed-body">
                      <div className="feed-top">
                        <span className="feed-user">U102</span>
                        <span className="badge badge-critical">Critical</span>
                      </div>
                      <span className="feed-action">Risk score escalated: 75 &rarr; 88 &rarr; 92</span>
                    </div>
                  </div>

                  <div className="live-feed-item high">
                    <span className="feed-time">10:42:26</span>
                    <div className="feed-body">
                      <div className="feed-top">
                        <span className="feed-user">U102</span>
                        <span className="badge badge-high">High Risk</span>
                      </div>
                      <span className="feed-action">USB storage connected (SanDisk 128GB)</span>
                    </div>
                  </div>

                  <div className="live-feed-item high">
                    <span className="feed-time">10:42:21</span>
                    <div className="feed-body">
                      <div className="feed-top">
                        <span className="feed-user">U102</span>
                        <span className="badge badge-high">Sensitive Access</span>
                      </div>
                      <span className="feed-action">Accessed restricted document: Project_Zenith</span>
                    </div>
                  </div>

                  <div className="live-feed-item medium">
                    <span className="feed-time">10:42:18</span>
                    <div className="feed-body">
                      <div className="feed-top">
                        <span className="feed-user">U102</span>
                        <span className="badge badge-medium">Download</span>
                      </div>
                      <span className="feed-action">Downloaded: Project-Zenith.pdf (128 MB)</span>
                    </div>
                  </div>

                  <div className="live-feed-item low">
                    <span className="feed-time">09:15:02</span>
                    <div className="feed-body">
                      <div className="feed-top">
                        <span className="feed-user">U101</span>
                        <span className="badge badge-low">Normal</span>
                      </div>
                      <span className="feed-action">Viewed company policies & PTO handbook</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="live-events-scroll">
                  {liveEvents.map((evt, idx) => (
                    <div key={idx} className={`live-feed-item ${evt.severity?.toLowerCase() || 'medium'}`}>
                      <span className="feed-time">{formatEventTime(evt.timestamp)}</span>
                      <div className="feed-body">
                        <div className="feed-top">
                          <span className="feed-user">{evt.user_id}</span>
                          <span className={`badge badge-${evt.severity?.toLowerCase() || 'info'}`}>
                            {evt.severity || 'LIVE'}
                          </span>
                        </div>
                        <span className="feed-action">
                          {evt.event_type}: {evt.resource || 'Corporate Resource'}
                        </span>
                        {evt.source && (
                          <span className="feed-source-pill">Source: {evt.source}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Risk Distribution Donut */}
          <div className="panel-card distribution-panel">
            <div className="panel-header">
              <div>
                <h3 className="panel-title">Risk Distribution</h3>
                <p className="panel-subtitle">Click a tier to filter accounts table</p>
              </div>
              {selectedTierFilter ? (
                <button
                  onClick={() => setSelectedTierFilter(null)}
                  className="btn btn-secondary btn-sm"
                >
                  <RotateCcw size={11} />
                  <span>Reset Filter</span>
                </button>
              ) : (
                <span className="badge badge-neutral">{totalUsers} Accounts</span>
              )}
            </div>

            <div className="donut-content">
              <div className="donut-chart-wrap">
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={68}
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
                        border: '1px solid #CBD5E1',
                        borderRadius: 6,
                        fontSize: 12,
                      }}
                      formatter={(val: any, name: any) => [`${val} Accounts`, `${name} Tier`]}
                    />
                  </PieChart>
                </ResponsiveContainer>

                <div className="donut-center-stat">
                  <span className="donut-val text-mono">{criticalCount + highRiskCount}</span>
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
          </div>
        </div>
      </div>
    </div>
  );
}
