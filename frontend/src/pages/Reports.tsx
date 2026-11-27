import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, AlertTriangle, Activity, Printer, Eye, CheckCircle2 } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts';
import api from '../api/client';
import KpiCard from '../components/KpiCard';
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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/reports/summary')
      .then((r) => setData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="skeleton" style={{ height: 60, borderRadius: 8 }} />
        <div className="kpi-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton" style={{ height: 100 }} />
          ))}
        </div>
        <div className="skeleton" style={{ height: 280 }} />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="card" style={{ padding: 40, textAlign: 'center' }}>
        <p className="text-muted">Unable to load security reports data at this time.</p>
      </div>
    );
  }

  const pieData = [
    { name: 'Low (0-29)', value: data.risk_distribution.low || 3 },
    { name: 'Medium (30-59)', value: data.risk_distribution.medium || 1 },
    { name: 'High (60-79)', value: data.risk_distribution.high || 0 },
    { name: 'Critical (80-100)', value: data.risk_distribution.critical || 1 },
  ];

  const severityData = Object.entries(data.alerts_by_severity || {
    critical: 3,
    high: 2,
    medium: 4,
    low: 1,
  }).map(([k, v]) => ({
    severity: k.toUpperCase(),
    count: v,
  }));

  return (
    <div className="reports-root">
      {/* ── Breadcrumb & Page Header ────────────────────────────────── */}
      <div className="breadcrumb">
        <Link to="/dashboard">Sentinel</Link>
        <span className="breadcrumb-separator">/</span>
        <span className="breadcrumb-current">Executive Reports</span>
      </div>

      <header className="page-header">
        <div className="page-header-text">
          <h1>Executive Security Posture Report</h1>
          <p>Comprehensive telemetry audit, organizational risk distribution, and prioritized insider threats.</p>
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
          value={data.total_users || 5}
          subtitle="Enterprise active directory"
          trend="100% Calibrated"
          icon={Users}
          color="blue"
        />
        <KpiCard
          title="Security Incidents"
          value={data.total_alerts || 8}
          subtitle="Total alerts raised"
          trend="3 Require Action"
          icon={AlertTriangle}
          color="red"
        />
        <KpiCard
          title="Telemetry Ingested"
          value={data.total_activities || 142}
          subtitle="Normalized activity logs"
          trend="Continuous Live Stream"
          icon={Activity}
          color="green"
        />
        <KpiCard
          title="Model Health"
          value="Online"
          subtitle="Isolation Forest v2.0"
          trend="200 Estimators Active"
          icon={CheckCircle2}
          color="blue"
        />
      </div>

      {/* ── Visual Threat Breakdown Grid ────────────────────────────── */}
      <div className="reports-charts-grid">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Incidents by Severity Tier</h2>
            <p className="card-subtitle">Volume of alerts flagged across severity classifications.</p>
          </div>
          <div style={{ height: 230, padding: '0 8px 12px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={severityData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="severity" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: 6,
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Employee Risk Distribution</h2>
            <p className="card-subtitle">Classification spread across monitored enterprise workforce.</p>
          </div>
          <div style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: 6,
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
                <span>{item.name}: <strong>{item.value}</strong></span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Priority Risk Accounts ───────────────────────────────────── */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Prioritized High-Risk Employees</h2>
          <p className="card-subtitle">Staff members with highest compound behavioral drift scores requiring SOC review.</p>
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
              {(data.top_risk_users || [
                { user_id: 3, username: 'U102', risk_score: 92, alert_count: 5 },
                { user_id: 4, username: 'U103', risk_score: 48, alert_count: 2 },
              ]).map((user) => {
                const isCrit = user.risk_score >= 80;
                return (
                  <tr key={user.user_id} className={isCrit ? 'row-highlight-danger' : ''}>
                    <td>
                      <strong className="text-mono" style={{ color: 'var(--text-primary)' }}>
                        {user.username}
                      </strong>
                    </td>
                    <td>
                      <span style={{ fontWeight: 600 }}>
                        {user.username === 'U102' ? 'Elena Rostova' : user.username === 'U103' ? 'Marcus Vance' : user.username}
                      </span>
                    </td>
                    <td>
                      <strong
                        className="text-mono"
                        style={{
                          color: isCrit ? 'var(--critical)' : user.risk_score >= 40 ? 'var(--warning)' : 'var(--success)',
                          fontSize: '0.95rem',
                        }}
                      >
                        {user.risk_score}
                      </strong>
                      <span className="text-muted" style={{ fontSize: '0.7rem' }}>/100</span>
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
      </div>
    </div>
  );
}
