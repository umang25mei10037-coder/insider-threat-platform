import { useEffect, useState, useMemo, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  RefreshCw,
  AlertCircle,
  AlertTriangle,
  ShieldAlert,
  Copy,
  Check,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import api from '../api/client';
import {
  PageTransition,
  LoadingSkeleton,
  EmptyState,
  RiskBadge,
} from '../components/ui/EnterpriseUI';
import { getDisplayName, getRiskColor, getSeverityFromScore } from '../utils/userDirectory';
import './UserDetail.css';

interface UserAccount {
  id: number;
  username: string;
  email: string;
  department: string;
  role: string;
  is_active: boolean;
}

interface RiskProfile {
  current_score: number;
  severity: string;
  anomaly_score: number;
  behavioral_drift: number;
  last_assessed?: string;
}

interface Baseline {
  typical_files_day: number;
  current_files_today: number;
  typical_login_time: string;
  current_login_time: string;
  typical_sensitive_files: number;
  current_sensitive_files: number;
  typical_transfer_mb: number;
  current_transfer_today: number;
}

interface ActivityEvent {
  id: number;
  event_type: string;
  details?: string;
  resource?: string;
  action?: string;
  risk_score: number;
  timestamp: string;
}

interface ProfileResponse {
  user: UserAccount;
  risk: RiskProfile;
  baseline: Baseline;
  recent_activity: ActivityEvent[];
  alerts?: Array<{
    id: number;
    risk_score: number;
    severity: string;
    description: string;
    created_at: string;
    is_reviewed: boolean;
    reasons?: string[];
  }>;
  sessions?: any[];
  risk_factors?: string[];
}

type WorkflowStep = 'overview' | 'behavior' | 'alerts' | 'timeline' | 'risk' | 'ai';

const WORKFLOW_STEPS: { id: WorkflowStep; stepNum: string; label: string }[] = [
  { id: 'overview', stepNum: '01', label: 'Overview' },
  { id: 'behavior', stepNum: '02', label: 'Behavioural Profile' },
  { id: 'alerts', stepNum: '03', label: 'Security Alerts' },
  { id: 'timeline', stepNum: '04', label: 'Activity Timeline' },
  { id: 'risk', stepNum: '05', label: 'Risk Analysis' },
  { id: 'ai', stepNum: '06', label: 'AI Assessment' },
];

export default function UserDetailPage() {
  const { userId } = useParams<{ userId: string }>();
  const [profileData, setProfileData] = useState<ProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<WorkflowStep>('overview');
  const [aiReport, setAiReport] = useState<any>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const loadProfile = useCallback(() => {
    if (!userId) return;
    setLoading(true);
    setError(null);
    setAiReport(null);

    api
      .get(`/users/${encodeURIComponent(userId)}/profile`)
      .then((res) => setProfileData(res.data))
      .catch((err) => {
        setError(
          err.response?.data?.detail ||
            `Failed to load employee profile for identifier '${userId}'.`
        );
      })
      .finally(() => setLoading(false));
  }, [userId]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleGenerateAIReport = async () => {
    if (!userId) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await api.post(`/ai/risk-report/${encodeURIComponent(userId)}`);
      setAiReport(res.data);
    } catch (err: any) {
      setAiError(err.response?.data?.detail || 'Unable to generate AI assessment report.');
    } finally {
      setAiLoading(false);
    }
  };

  const copyReport = () => {
    if (!aiReport) return;
    navigator.clipboard.writeText(JSON.stringify(aiReport, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const riskHistory = useMemo(() => {
    const acts = profileData?.recent_activity || [];
    if (acts.length === 0) {
      return [{ time: 'Current', score: Math.round(profileData?.risk?.current_score ?? 0) }];
    }
    return acts
      .slice(0, 10)
      .reverse()
      .map((a, idx) => ({
        time: a.timestamp
          ? new Date(a.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : `E${idx + 1}`,
        score: Math.round(a.risk_score || 0),
      }));
  }, [profileData]);

  if (loading) {
    return (
      <div className="user-investigation-root">
        <LoadingSkeleton cards={2} rows={5} />
      </div>
    );
  }

  if (error || !profileData) {
    return (
      <div className="user-investigation-root">
        <EmptyState
          icon={AlertCircle}
          tone="danger"
          title="Employee Lookup Failed"
          description={error || `No profile found for '${userId}'.`}
          action={
            <div style={{ display: 'flex', gap: 8 }}>
              <Link to="/users" className="btn btn-secondary">
                <ArrowLeft size={14} />
                <span>Back to Employees</span>
              </Link>
              <button type="button" className="btn btn-primary" onClick={loadProfile}>
                <RefreshCw size={14} />
                <span>Retry Lookup</span>
              </button>
            </div>
          }
        />
      </div>
    );
  }

  const { user, risk, baseline, recent_activity } = profileData;
  const alerts = profileData.alerts || [];
  const riskFactors = profileData.risk_factors || [];
  const currentRisk = Math.round(risk?.current_score ?? 0);
  const sev = risk?.severity || getSeverityFromScore(currentRisk);
  const displayName = getDisplayName(user.username);
  const anomalyPct = Math.round((risk?.anomaly_score ?? 0) * 100);
  const driftPct = Math.round((risk?.behavioral_drift ?? 0) * 100);

  return (
    <PageTransition className="user-investigation-root">
      {/* ── Breadcrumb ─────────────────────────────────────────────── */}
      <div className="breadcrumb">
        <Link to="/dashboard">Sentinel</Link>
        <span className="breadcrumb-separator">/</span>
        <Link to="/users">Employees</Link>
        <span className="breadcrumb-separator">/</span>
        <span className="breadcrumb-current">{user.username}</span>
      </div>

      {/* ── Header: Subject & Current Status ──────────────────────── */}
      <div className="investigation-header">
        <div className="inv-header-left">
          <Link to="/users" className="btn btn-secondary btn-sm inv-back-btn">
            <ArrowLeft size={14} />
            <span>All Employees</span>
          </Link>
          <div className="inv-subject-meta">
            <div className="inv-subject-title-row">
              <h1>
                {displayName} ({user.username})
              </h1>
              <span className={`badge ${user.is_active ? 'badge-low' : 'badge-neutral'}`}>
                {user.is_active ? 'Active Account' : 'Inactive'}
              </span>
              {currentRisk >= 60 && (
                <span className="badge badge-critical">Under Investigation</span>
              )}
            </div>
            <p className="inv-subject-desc">
              {user.department} · {user.role} · {user.email}
            </p>
          </div>
        </div>

        <div className="inv-header-score-card">
          <div className="inv-score-box">
            <span className="inv-score-lbl">Risk Score</span>
            <div className="inv-score-val-wrap">
              <span
                className="inv-score-number text-mono"
                style={{ color: getRiskColor(currentRisk) }}
              >
                {currentRisk}
              </span>
              <span className="inv-score-max">/100</span>
            </div>
          </div>
          <RiskBadge severity={sev} />
        </div>
      </div>

      {/* ── Risk Drivers Callout (Dynamic from API) ───────────────── */}
      {riskFactors.length > 0 ? (
        <section className="high-risk-callout-card" aria-label="Investigation Drivers">
          <div className="callout-header">
            <div className="callout-title-wrap">
              <ShieldAlert size={18} className="text-danger" />
              <h3>Active Behavioural Risk Drivers</h3>
            </div>
            <span className="badge badge-critical">{riskFactors.length} Indicators</span>
          </div>

          <div className="callout-reasons-grid">
            {riskFactors.map((factor, idx) => (
              <div key={idx} className="reason-item">
                <span className="reason-num">{idx + 1}</span>
                <div className="reason-body">
                  <strong>Indicator #{idx + 1}</strong>
                  <span>{factor}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <section
          className="panel-card"
          style={{
            padding: '14px 18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderLeft: '4px solid var(--success)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <CheckCircle2 size={18} className="text-success" />
            <div>
              <strong style={{ fontSize: '0.9rem' }}>Nominal Behavioural Baseline</strong>
              <p style={{ margin: 0, fontSize: '0.8rem' }}>
                No high-risk behavioural anomalies are currently flagged for {user.username}.
              </p>
            </div>
          </div>
          <span className="badge badge-low">LOW RISK</span>
        </section>
      )}

      {/* ── Horizontal Workflow Navigation Tabs ───────────────────── */}
      <nav className="workflow-nav-bar" aria-label="Employee Profile Sections">
        {WORKFLOW_STEPS.map((step) => (
          <button
            key={step.id}
            type="button"
            className={`workflow-step-btn ${activeTab === step.id ? 'active' : ''}`}
            onClick={() => setActiveTab(step.id)}
          >
            <span className="step-number">{step.stepNum}</span>
            <span className="step-label">{step.label}</span>
          </button>
        ))}
      </nav>

      {/* ── Workflow Step Content Views ───────────────────────────── */}
      <div className="workflow-tab-content">
        {/* 01. OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="tab-pane overview-pane">
            <div className="pane-grid-2col">
              <div className="panel-card">
                <div className="panel-header">
                  <h3 className="panel-title">Employee Information</h3>
                  <span className={`badge ${user.is_active ? 'badge-low' : 'badge-neutral'}`}>
                    {user.is_active ? 'Active' : 'Disabled'}
                  </span>
                </div>
                <div className="account-details-grid">
                  <div className="detail-item">
                    <span className="detail-label">Employee ID</span>
                    <strong className="text-mono">{user.username}</strong>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Full Name</span>
                    <strong>{displayName}</strong>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Corporate Email</span>
                    <span>{user.email}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Department</span>
                    <span>{user.department}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Assigned Role</span>
                    <span>{user.role}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Behavioural Drift</span>
                    <strong className="text-mono">{driftPct}%</strong>
                  </div>
                </div>

                <div className="action-recommendation-box">
                  <div className="rec-top">
                    <AlertTriangle size={16} className={currentRisk >= 60 ? 'text-danger' : 'text-primary'} />
                    <strong>Recommended Next Step</strong>
                  </div>
                  <p>
                    {currentRisk >= 60
                      ? 'Review recent sensitive-file access, verify workstation sessions, and generate an AI Security Assessment.'
                      : 'Behaviour aligns with baseline. Continue passive telemetry monitoring.'}
                  </p>
                  <div className="rec-buttons">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => setActiveTab('timeline')}
                    >
                      <span>View Activity Timeline &rarr;</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setActiveTab('ai')}
                    >
                      <Sparkles size={13} />
                      <span>AI Assessment</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="panel-card">
                <div className="panel-header">
                  <div>
                    <h3 className="panel-title">Recent Activities</h3>
                    <p className="panel-subtitle">Latest telemetry actions for {user.username}</p>
                  </div>
                  <button
                    type="button"
                    className="panel-link"
                    onClick={() => setActiveTab('timeline')}
                  >
                    Full Timeline &rarr;
                  </button>
                </div>

                {recent_activity.length === 0 ? (
                  <EmptyState
                    icon={Clock}
                    title="No Recent Activities"
                    description={`No recent activity events recorded for ${user.username}.`}
                  />
                ) : (
                  <div className="activity-mini-list">
                    {recent_activity.slice(0, 6).map((act) => (
                      <div key={act.id} className="act-mini-item">
                        <Clock size={14} className="text-muted" />
                        <div className="act-mini-info">
                          <span className="act-mini-action">
                            {(act.event_type || act.action || 'EVENT').replace(/_/g, ' ')}
                          </span>
                          {(act.details || act.resource) && (
                            <span className="act-mini-resource">{act.details || act.resource}</span>
                          )}
                        </div>
                        <span className="act-mini-time">
                          {act.timestamp ? new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 02. BEHAVIOURAL PROFILE */}
        {activeTab === 'behavior' && (
          <div className="tab-pane behavior-pane">
            <div className="panel-card">
              <div className="panel-header">
                <div>
                  <h3 className="panel-title">Behavioural Profile: Baseline vs. Current</h3>
                  <p className="panel-subtitle">
                    Comparison of {user.username}&rsquo;s historical baseline against today&rsquo;s observed telemetry
                  </p>
                </div>
                <span className="badge badge-info">Drift: {driftPct}%</span>
              </div>

              <div className="data-table-container" style={{ border: 'none', borderRadius: 0 }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Behaviour Dimension</th>
                      <th>Normal Baseline</th>
                      <th>Current Observed</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>
                        <strong>Login Window</strong>
                        <span className="table-sub-desc">Primary shift authentication</span>
                      </td>
                      <td className="text-mono">{baseline.typical_login_time}</td>
                      <td className="text-mono font-semibold">{baseline.current_login_time}</td>
                      <td>
                        <span className={`badge ${baseline.current_login_time !== baseline.typical_login_time ? 'badge-medium' : 'badge-low'}`}>
                          {baseline.current_login_time !== baseline.typical_login_time ? 'Shifted' : 'Normal'}
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td>
                        <strong>Files Accessed Today</strong>
                        <span className="table-sub-desc">Document read operations</span>
                      </td>
                      <td className="text-mono">{baseline.typical_files_day} / day</td>
                      <td className="text-mono font-semibold">{baseline.current_files_today} files</td>
                      <td>
                        <span className={`badge ${baseline.current_files_today > baseline.typical_files_day * 2 ? 'badge-critical' : 'badge-low'}`}>
                          {baseline.current_files_today > baseline.typical_files_day * 2 ? 'Spike' : 'Normal'}
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td>
                        <strong>Sensitive Files</strong>
                        <span className="table-sub-desc">Restricted repository reads</span>
                      </td>
                      <td className="text-mono">{baseline.typical_sensitive_files} / day</td>
                      <td className="text-mono font-semibold">{baseline.current_sensitive_files} files</td>
                      <td>
                        <span className={`badge ${baseline.current_sensitive_files > 0 ? 'badge-critical' : 'badge-low'}`}>
                          {baseline.current_sensitive_files > 0 ? 'Elevated' : 'Normal'}
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td>
                        <strong>Data Transfer Volume</strong>
                        <span className="table-sub-desc">Outbound / download egress</span>
                      </td>
                      <td className="text-mono">{baseline.typical_transfer_mb} MB / day</td>
                      <td className="text-mono font-semibold">{baseline.current_transfer_today} MB</td>
                      <td>
                        <span className={`badge ${baseline.current_transfer_today > 100 ? 'badge-critical' : 'badge-low'}`}>
                          {baseline.current_transfer_today > 100 ? 'High Egress' : 'Normal'}
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 03. SECURITY ALERTS */}
        {activeTab === 'alerts' && (
          <div className="tab-pane alerts-pane">
            <div className="panel-card">
              <div className="panel-header">
                <div>
                  <h3 className="panel-title">Security Alerts for {user.username}</h3>
                  <p className="panel-subtitle">Rule and ML engine triggered incidents</p>
                </div>
                <RiskBadge severity={sev} />
              </div>

              {alerts.length === 0 ? (
                <EmptyState
                  icon={CheckCircle2}
                  tone="success"
                  title="No Security Alerts"
                  description={`No security alerts have been raised for ${user.username}.`}
                />
              ) : (
                <div className="data-table-container" style={{ border: 'none', borderRadius: 0 }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Severity</th>
                        <th>Alert Summary</th>
                        <th>Detected At</th>
                        <th>Risk</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {alerts.map((al) => (
                        <tr key={al.id}>
                          <td>
                            <RiskBadge severity={al.severity} />
                          </td>
                          <td>
                            <strong>{al.description || 'Behavioural anomaly detected'}</strong>
                            {al.reasons && al.reasons.length > 0 && (
                              <span className="table-sub-desc">{al.reasons.join(' · ')}</span>
                            )}
                          </td>
                          <td className="text-muted" style={{ fontSize: '0.78rem' }}>
                            {al.created_at ? new Date(al.created_at).toLocaleString() : 'Recent'}
                          </td>
                          <td>
                            <strong className="text-mono" style={{ color: getRiskColor(al.risk_score) }}>
                              {al.risk_score}/100
                            </strong>
                          </td>
                          <td>
                            <span className={`badge ${al.is_reviewed ? 'badge-low' : 'badge-critical'}`}>
                              {al.is_reviewed ? 'Reviewed' : 'Open'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 04. TIMELINE */}
        {activeTab === 'timeline' && (
          <div className="tab-pane timeline-pane">
            <div className="panel-card">
              <div className="panel-header">
                <div>
                  <h3 className="panel-title">Historical Activity Timeline</h3>
                  <p className="panel-subtitle">Chronological telemetry events for {user.username}</p>
                </div>
                <span className="badge badge-info">{recent_activity.length} Events</span>
              </div>

              {recent_activity.length === 0 ? (
                <EmptyState
                  icon={Clock}
                  title="No Timeline Events"
                  description={`No telemetry events recorded for ${user.username} yet.`}
                />
              ) : (
                <div className="timeline-flow">
                  {recent_activity.map((item, idx) => {
                    const tlType =
                      item.risk_score >= 80
                        ? 'critical'
                        : item.risk_score >= 40
                        ? 'anomalous'
                        : 'normal';
                    return (
                      <div key={item.id} className={`timeline-row ${tlType}`}>
                        <div className="tl-time-cell">
                          <span className="tl-time text-mono">
                            {item.timestamp
                              ? new Date(item.timestamp).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : 'Recent'}
                          </span>
                        </div>
                        <div className="tl-marker-col">
                          <div className={`tl-node ${tlType}`} />
                          {idx < recent_activity.length - 1 && <div className="tl-line" />}
                        </div>
                        <div className="tl-content-card">
                          <div className="tl-title-row">
                            <h4 className="tl-title">
                              {(item.event_type || 'EVENT').replace(/_/g, ' ')}
                            </h4>
                            <RiskBadge
                              severity={getSeverityFromScore(item.risk_score || 0)}
                              score={Math.round(item.risk_score || 0)}
                            />
                          </div>
                          <p className="tl-desc">
                            {item.details || item.resource || 'Telemetry event logged.'}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 05. RISK ANALYSIS */}
        {activeTab === 'risk' && (
          <div className="tab-pane risk-pane">
            <div className="pane-grid-2col">
              <div className="panel-card">
                <div className="panel-header">
                  <div>
                    <h3 className="panel-title">Risk Score &amp; Drift Breakdown</h3>
                    <p className="panel-subtitle">
                      Isolation Forest &amp; Risk Fusion metrics (Score: {currentRisk}/100)
                    </p>
                  </div>
                  <RiskBadge severity={sev} score={currentRisk} />
                </div>

                <div className="risk-factor-list">
                  <div className="factor-item">
                    <div className="factor-top">
                      <span>Isolation Forest Anomaly Score</span>
                      <strong className="text-mono">{anomalyPct}%</strong>
                    </div>
                    <div className="factor-bar-bg">
                      <div
                        className="factor-bar-fill"
                        style={{ width: `${Math.min(100, anomalyPct)}%`, backgroundColor: '#2563EB' }}
                      />
                    </div>
                  </div>

                  <div className="factor-item">
                    <div className="factor-top">
                      <span>Behavioural Baseline Drift</span>
                      <strong className="text-mono">{driftPct}%</strong>
                    </div>
                    <div className="factor-bar-bg">
                      <div
                        className="factor-bar-fill"
                        style={{ width: `${Math.min(100, driftPct)}%`, backgroundColor: '#D97706' }}
                      />
                    </div>
                  </div>

                  <div className="factor-item">
                    <div className="factor-top">
                      <span>Composite Risk Fusion Score</span>
                      <strong className="text-mono">{currentRisk}/100</strong>
                    </div>
                    <div className="factor-bar-bg">
                      <div
                        className="factor-bar-fill"
                        style={{
                          width: `${Math.min(100, currentRisk)}%`,
                          backgroundColor: getRiskColor(currentRisk),
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="panel-card">
                <div className="panel-header">
                  <div>
                    <h3 className="panel-title">Behavioural Drift Trend</h3>
                    <p className="panel-subtitle">Risk score progression across recent telemetry</p>
                  </div>
                </div>
                <div style={{ padding: '20px' }}>
                  <ResponsiveContainer width="100%" height={230}>
                    <LineChart data={riskHistory}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                      <XAxis dataKey="time" stroke="#94A3B8" fontSize={11} />
                      <YAxis stroke="#94A3B8" fontSize={11} domain={[0, 100]} />
                      <Tooltip
                        contentStyle={{
                          background: '#FFFFFF',
                          border: '1px solid #E2E8F0',
                          borderRadius: 8,
                          fontSize: 12,
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="score"
                        stroke={getRiskColor(currentRisk)}
                        strokeWidth={2.5}
                        dot={{ fill: getRiskColor(currentRisk), r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 06. AI SECURITY ASSESSMENT */}
        {activeTab === 'ai' && (
          <div className="tab-pane ai-pane">
            <div className="panel-card ai-report-card">
              <div className="ai-report-header">
                <div>
                  <div className="ai-title-wrap">
                    <Sparkles size={18} className="text-primary" />
                    <h3 className="panel-title">AI Security Assessment</h3>
                  </div>
                  <p className="panel-subtitle">
                    Explainable risk synthesis generated from {user.username}&rsquo;s telemetry and baseline deviations
                  </p>
                </div>

                <div className="ai-report-actions">
                  {aiReport && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={copyReport}
                    >
                      {copied ? <Check size={13} /> : <Copy size={13} />}
                      <span>{copied ? 'Copied' : 'Copy JSON'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={aiLoading}
                    onClick={handleGenerateAIReport}
                  >
                    <RefreshCw size={13} className={aiLoading ? 'spin' : ''} />
                    <span>
                      {aiLoading
                        ? 'Generating...'
                        : aiReport
                        ? 'Regenerate Assessment'
                        : 'Generate Assessment'}
                    </span>
                  </button>
                </div>
              </div>

              {aiError && (
                <div className="auth-error-banner" style={{ margin: '0 20px 16px' }}>
                  <AlertCircle size={15} />
                  <span>{aiError}</span>
                </div>
              )}

              {!aiReport ? (
                <div className="ai-empty-prompt">
                  <div className="ai-prompt-box">
                    <h4>Generate Explainable Security Assessment</h4>
                    <p>
                      Sentinel&rsquo;s AI assessment service will analyze {user.username}&rsquo;s baseline deviations, Isolation Forest anomaly score, and active risk factors to produce an executive summary and remediation steps.
                    </p>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={aiLoading}
                      onClick={handleGenerateAIReport}
                    >
                      <Sparkles size={15} />
                      <span>{aiLoading ? 'Synthesizing Telemetry...' : 'Generate AI Assessment Report'}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="ai-report-body">
                  <div className="ai-section">
                    <h4 className="ai-section-title">Executive Summary</h4>
                    <p className="ai-summary-text">
                      {aiReport.executive_summary || 'Assessment generated successfully.'}
                    </p>
                  </div>

                  {Array.isArray(aiReport.key_findings) && aiReport.key_findings.length > 0 && (
                    <div className="ai-section">
                      <h4 className="ai-section-title">Key Findings</h4>
                      <ul className="ai-bullet-list">
                        {aiReport.key_findings.map((f: string, idx: number) => (
                          <li key={idx}>{f}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {Array.isArray(aiReport.recommended_actions) && aiReport.recommended_actions.length > 0 && (
                    <div className="ai-section">
                      <h4 className="ai-section-title">Recommended Actions</h4>
                      <ul className="ai-bullet-list">
                        {aiReport.recommended_actions.map((act: string, idx: number) => (
                          <li key={idx}>{act}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  );
}
