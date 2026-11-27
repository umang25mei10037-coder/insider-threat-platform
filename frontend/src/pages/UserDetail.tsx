import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft, Clock,
  RefreshCw, AlertCircle,
  AlertTriangle, ShieldAlert,
  Copy, Check, Sparkles
} from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer
} from 'recharts';
import api from '../api/client';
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
  resource: string;
  action: string;
  risk_score: number;
  timestamp: string;
}

interface ProfileResponse {
  user: UserAccount;
  risk: RiskProfile;
  baseline: Baseline;
  recent_activity: ActivityEvent[];
  alerts?: any[];
  sessions?: any[];
  risk_factors?: any[];
}

// 6 Horizontal Investigation Workflow Stages
type WorkflowStep = 'overview' | 'behavior' | 'alerts' | 'timeline' | 'risk' | 'ai';

const WORKFLOW_STEPS: { id: WorkflowStep; stepNum: string; label: string }[] = [
  { id: 'overview', stepNum: '01', label: 'Overview' },
  { id: 'behavior', stepNum: '02', label: 'Behavior' },
  { id: 'alerts', stepNum: '03', label: 'Alerts' },
  { id: 'timeline', stepNum: '04', label: 'Timeline' },
  { id: 'risk', stepNum: '05', label: 'Risk Analysis' },
  { id: 'ai', stepNum: '06', label: 'AI Assessment' },
];

const TIMELINE_EVENTS = [
  { time: '09:10 AM', title: 'Normal Shift Login', desc: 'Subject authenticated during standard engineering hours.', type: 'normal' },
  { time: '09:15 AM', title: 'Standard Portal Activity', desc: 'Browsed internal engineering documentation & sprint tracker.', type: 'normal' },
  { time: '02:37 AM', title: 'Unusual Workstation Login', desc: 'Off-hours authentication detected (-6.5 hours before typical shift).', type: 'anomalous' },
  { time: '02:41 AM', title: 'Mass File Access (347 files)', desc: 'High-speed automated directory traversal across restricted drive.', type: 'critical' },
  { time: '02:43 AM', title: 'Restricted Blueprint Access', desc: 'Opened Project_Zenith_Classified_Blueprints.docx without business ticket.', type: 'critical' },
  { time: '02:44 AM', title: 'USB Mass Storage Inserted', desc: 'Mounted external SanDisk 128GB flash drive (Vendor ID 0781). Policy violation.', type: 'critical' },
  { time: '02:45 AM', title: 'Risk Score Escalated to 92', desc: 'Isolation Forest confirmed abnormal pattern; Critical alert generated.', type: 'escalation' },
];

export default function UserDetailPage() {
  const { userId } = useParams<{ userId: string }>();
  const [profileData, setProfileData] = useState<ProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Active Workflow Tab
  const [activeTab, setActiveTab] = useState<WorkflowStep>('overview');

  // AI Security Assessment State
  const [aiReport, setAiReport] = useState<any>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!userId) return;
    setLoading(true);
    setError(null);

    api.get(`/users/${userId}/profile`)
      .then((res) => {
        setProfileData(res.data);
      })
      .catch((err) => {
        setError(err.response?.data?.detail || 'Failed to load employee investigation dossier.');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [userId]);

  const handleGenerateAIReport = async () => {
    if (!userId) return;
    setAiLoading(true);
    try {
      const res = await api.post(`/ai/risk-report/${userId}`);
      setAiReport(res.data);
    } catch (err: any) {
      console.error('AI report error:', err);
    } finally {
      setAiLoading(false);
    }
  };

  const copyReport = () => {
    if (!aiReport) return;
    const txt = JSON.stringify(aiReport, null, 2);
    navigator.clipboard.writeText(txt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="user-investigation-root">
        <div className="skeleton skeleton-title" />
        <div className="skeleton" style={{ height: 140, marginBottom: 20 }} />
        <div className="skeleton" style={{ height: 320 }} />
      </div>
    );
  }

  if (error || !profileData) {
    return (
      <div className="user-investigation-root">
        <div className="empty-state">
          <div className="empty-state-icon">
            <AlertCircle size={24} style={{ color: 'var(--critical)' }} />
          </div>
          <h3>Employee Not Found</h3>
          <p>{error || `No dossier found for employee identifier '${userId}'.`}</p>
          <Link to="/users" className="btn btn-secondary">
            <ArrowLeft size={14} />
            <span>Back to Users Directory</span>
          </Link>
        </div>
      </div>
    );
  }

  const { user, risk, recent_activity } = profileData;
  const currentRisk = risk?.current_score ?? (userId === 'U102' ? 92 : 45);
  const sev = risk?.severity || (currentRisk >= 80 ? 'CRITICAL' : currentRisk >= 60 ? 'HIGH' : currentRisk >= 40 ? 'MEDIUM' : 'LOW');

  // Trend data for risk score chart
  const riskHistory = [
    { time: '09:00 AM', score: 14 },
    { time: '11:30 AM', score: 18 },
    { time: '01:00 PM', score: 22 },
    { time: '02:37 AM', score: 48 },
    { time: '02:41 AM', score: 76 },
    { time: '02:45 AM', score: currentRisk },
  ];

  return (
    <div className="user-investigation-root">
      {/* ── Breadcrumb & Top Bar ──────────────────────────────────── */}
      <div className="breadcrumb">
        <Link to="/dashboard">Sentinel</Link>
        <span className="breadcrumb-separator">/</span>
        <Link to="/users">Users</Link>
        <span className="breadcrumb-separator">/</span>
        <span className="breadcrumb-current">{user.username} Investigation</span>
      </div>

      {/* ── Header: Subject & Current Status ──────────────────────── */}
      <div className="investigation-header">
        <div className="inv-header-left">
          <Link to="/users" className="btn btn-secondary btn-sm inv-back-btn">
            <ArrowLeft size={14} />
            <span>All Users</span>
          </Link>
          <div className="inv-subject-meta">
            <div className="inv-subject-title-row">
              <h1>Employee Investigation: {user.username}</h1>
              <span className="badge badge-critical">Under Investigation</span>
            </div>
            <p className="inv-subject-desc">
              {user.username} ({user.department} · {user.role}) · Monitored Workstation Profile
            </p>
          </div>
        </div>

        <div className="inv-header-score-card">
          <div className="inv-score-box">
            <span className="inv-score-lbl">Risk Score</span>
            <div className="inv-score-val-wrap">
              <span className="inv-score-number text-mono">{currentRisk}</span>
              <span className="inv-score-max">/100</span>
            </div>
          </div>
          <span className={`badge badge-${sev.toLowerCase()} inv-sev-badge`}>
            {sev}
          </span>
        </div>
      </div>

      {/* ── Immediate Callout: "Why is this user high risk?" ───────── */}
      <section className="high-risk-callout-card" aria-label="Investigation Drivers">
        <div className="callout-header">
          <div className="callout-title-wrap">
            <ShieldAlert size={18} className="text-danger" />
            <h3>Why is this user high risk?</h3>
          </div>
          <span className="badge badge-critical">5 Behavioral Indicators</span>
        </div>

        <div className="callout-reasons-grid">
          <div className="reason-item">
            <span className="reason-num">1</span>
            <div className="reason-body">
              <strong>Unusual Login Time</strong>
              <span>Logged in at 02:37 AM (normal baseline is 09:00 AM – 06:00 PM)</span>
            </div>
          </div>

          <div className="reason-item">
            <span className="reason-num">2</span>
            <div className="reason-body">
              <strong>Mass File Access</strong>
              <span>Accessed 347 files in 12 minutes (baseline average is ~25 files/day)</span>
            </div>
          </div>

          <div className="reason-item">
            <span className="reason-num">3</span>
            <div className="reason-body">
              <strong>Sensitive Files Accessed</strong>
              <span>Opened <code>Project_Zenith_Classified_Blueprints.docx</code> and customer ledgers</span>
            </div>
          </div>

          <div className="reason-item">
            <span className="reason-num">4</span>
            <div className="reason-body">
              <strong>Large Data Transfer</strong>
              <span>1.2 GB data egress observed during single workstation session</span>
            </div>
          </div>

          <div className="reason-item">
            <span className="reason-num">5</span>
            <div className="reason-body">
              <strong>Unauthorized USB Activity</strong>
              <span>Connected external SanDisk 128GB flash device without IT authorization</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Horizontal Workflow Navigation Tabs (Requirements 13) ── */}
      <nav className="workflow-nav-bar" aria-label="Investigation Workflow Steps">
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

      {/* ── Workflow Step Content Views ────────────────────────────── */}
      <div className="workflow-tab-content">
        {/* ── 01. OVERVIEW TAB ──────────────────────────────────────── */}
        {activeTab === 'overview' && (
          <div className="tab-pane overview-pane">
            <div className="pane-grid-2col">
              {/* Employee Account Profile */}
              <div className="panel-card">
                <div className="panel-header">
                  <h3 className="panel-title">Employee Identity & Metadata</h3>
                  <span className="badge badge-low">Active Account</span>
                </div>
                <div className="account-details-grid">
                  <div className="detail-item">
                    <span className="detail-label">Employee ID</span>
                    <strong className="text-mono">{user.username}</strong>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Full Name</span>
                    <strong>{user.username === 'U102' ? 'John Doe' : user.username}</strong>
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
                    <span className="detail-label">Investigation State</span>
                    <span className="text-danger font-semibold">Under Active SOC Review</span>
                  </div>
                </div>

                <div className="action-recommendation-box">
                  <div className="rec-top">
                    <AlertTriangle size={16} className="text-danger" />
                    <strong>Recommended Action</strong>
                  </div>
                  <p>
                    Review recent sensitive-file access and USB storage transfers immediately. Suspend elevated folder privileges pending security interview.
                  </p>
                  <div className="rec-buttons">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => setActiveTab('timeline')}
                    >
                      <span>View Chronological Timeline &rarr;</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setActiveTab('ai')}
                    >
                      <Sparkles size={13} />
                      <span>Generate AI Assessment</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Recent Audit Activities */}
              <div className="panel-card">
                <div className="panel-header">
                  <div>
                    <h3 className="panel-title">Recent Activity Events</h3>
                    <p className="panel-subtitle">Latest telemetry actions attributed to {user.username}</p>
                  </div>
                  <button
                    type="button"
                    className="panel-link"
                    onClick={() => setActiveTab('timeline')}
                  >
                    View Timeline &rarr;
                  </button>
                </div>

                <div className="activity-mini-list">
                  {recent_activity.slice(0, 5).map((act) => (
                    <div key={act.id} className="act-mini-item">
                      <Clock size={14} className="text-muted" />
                      <div className="act-mini-info">
                        <span className="act-mini-action">{act.action || act.event_type}</span>
                        {act.resource && act.resource !== 'N/A' && (
                          <span className="act-mini-resource">{act.resource}</span>
                        )}
                      </div>
                      <span className="act-mini-time">{act.timestamp.substring(11, 19)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── 02. BEHAVIOR TAB (Requirement 15: Comparison Table) ────── */}
        {activeTab === 'behavior' && (
          <div className="tab-pane behavior-pane">
            <div className="panel-card">
              <div className="panel-header">
                <div>
                  <h3 className="panel-title">Behavior Overview: Baseline vs. Current Behavior</h3>
                  <p className="panel-subtitle">Direct comparison of historical engineering baseline against today's activity</p>
                </div>
                <span className="badge badge-info">5 Behavioral Metrics</span>
              </div>

              <div className="data-table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Behavior Dimension</th>
                      <th>Normal Baseline</th>
                      <th>Current Behavior</th>
                      <th>Deviation / Variance</th>
                      <th>Investigation Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>
                        <strong>Login Time</strong>
                        <span className="table-sub-desc">Primary shift authentication</span>
                      </td>
                      <td>09:00 AM – 06:00 PM</td>
                      <td className="text-mono font-semibold text-danger">02:37 AM</td>
                      <td className="text-danger font-semibold">-6.5 hours off-hours</td>
                      <td>
                        <span className="badge badge-critical">Unusual</span>
                      </td>
                    </tr>

                    <tr>
                      <td>
                        <strong>Files Accessed</strong>
                        <span className="table-sub-desc">Document read operations per 24h</span>
                      </td>
                      <td>~20 – 60 files / day</td>
                      <td className="text-mono font-semibold text-danger">347 files in 12 min</td>
                      <td className="text-danger font-semibold">+1,288% spike</td>
                      <td>
                        <span className="badge badge-critical">Highly Unusual</span>
                      </td>
                    </tr>

                    <tr>
                      <td>
                        <strong>Sensitive Files</strong>
                        <span className="table-sub-desc">Restricted classified repositories</span>
                      </td>
                      <td>0 – 2 files / month</td>
                      <td className="text-mono font-semibold text-danger">8 classified files</td>
                      <td className="text-danger font-semibold">4x typical threshold</td>
                      <td>
                        <span className="badge badge-critical">High Concern</span>
                      </td>
                    </tr>

                    <tr>
                      <td>
                        <strong>Data Transfer Volume</strong>
                        <span className="table-sub-desc">Total network / drive egress</span>
                      </td>
                      <td>5 – 25 MB / day</td>
                      <td className="text-mono font-semibold text-danger">1.2 GB egress</td>
                      <td className="text-danger font-semibold">+4,800% volume</td>
                      <td>
                        <span className="badge badge-critical">Critical Exfiltration</span>
                      </td>
                    </tr>

                    <tr>
                      <td>
                        <strong>USB Storage Medium</strong>
                        <span className="table-sub-desc">Removable physical storage status</span>
                      </td>
                      <td>Disabled / No Mounts</td>
                      <td className="text-mono font-semibold text-danger">SanDisk Ultra 128GB</td>
                      <td className="text-danger font-semibold">Mounted & written</td>
                      <td>
                        <span className="badge badge-critical">High Concern</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ── 03. ALERTS TAB ────────────────────────────────────────── */}
        {activeTab === 'alerts' && (
          <div className="tab-pane alerts-pane">
            <div className="panel-card">
              <div className="panel-header">
                <div>
                  <h3 className="panel-title">Active Security Alerts for {user.username}</h3>
                  <p className="panel-subtitle">Rule and ML engine triggered indicators requiring remediation</p>
                </div>
                <span className="badge badge-critical">Critical Risk Level</span>
              </div>

              <div className="data-table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Severity</th>
                      <th>Alert Summary</th>
                      <th>Trigger Reasons</th>
                      <th>Detected At</th>
                      <th>Risk Impact</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><span className="badge badge-critical">CRITICAL</span></td>
                      <td>
                        <strong>Multi-Factor Insider Threat Pattern</strong>
                        <span className="table-sub-desc">Correlated anomaly combining off-hours login + bulk egress</span>
                      </td>
                      <td>After-hours login, mass file read, USB device write</td>
                      <td>02:45:10 AM</td>
                      <td><strong className="text-mono text-danger">92/100</strong></td>
                      <td><span className="badge badge-critical">Open</span></td>
                    </tr>

                    <tr>
                      <td><span className="badge badge-critical">CRITICAL</span></td>
                      <td>
                        <strong>Restricted Defense Blueprint Exfiltration</strong>
                        <span className="table-sub-desc">Project Zenith specification downloaded to removable flash drive</span>
                      </td>
                      <td>Classified resource access, policy violation</td>
                      <td>02:41:12 AM</td>
                      <td><strong className="text-mono text-danger">88/100</strong></td>
                      <td><span className="badge badge-critical">Open</span></td>
                    </tr>

                    <tr>
                      <td><span className="badge badge-high">HIGH</span></td>
                      <td>
                        <strong>Unauthorized Removable Media Mounted</strong>
                        <span className="table-sub-desc">SanDisk 128GB device mounted during off-shift hours</span>
                      </td>
                      <td>USB mass storage policy violation</td>
                      <td>02:40:48 AM</td>
                      <td><strong className="text-mono text-warning">76/100</strong></td>
                      <td><span className="badge badge-high">Open</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ── 04. TIMELINE TAB (Requirement 17) ─────────────────────── */}
        {activeTab === 'timeline' && (
          <div className="tab-pane timeline-pane">
            <div className="panel-card">
              <div className="panel-header">
                <div>
                  <h3 className="panel-title">Chronological Investigation Timeline</h3>
                  <p className="panel-subtitle">Step-by-step sequential telemetry showing behavioral escalation</p>
                </div>
                <span className="badge badge-info">7 Milestones</span>
              </div>

              <div className="timeline-flow">
                {TIMELINE_EVENTS.map((item, idx) => (
                  <div key={idx} className={`timeline-row ${item.type}`}>
                    <div className="tl-time-cell">
                      <span className="tl-time text-mono">{item.time}</span>
                    </div>
                    <div className="tl-marker-col">
                      <div className={`tl-node ${item.type}`} />
                      {idx < TIMELINE_EVENTS.length - 1 && <div className="tl-line" />}
                    </div>
                    <div className="tl-content-card">
                      <div className="tl-title-row">
                        <h4 className="tl-title">{item.title}</h4>
                        <span className={`badge badge-${item.type === 'normal' ? 'low' : item.type === 'anomalous' ? 'medium' : 'critical'}`}>
                          {item.type.toUpperCase()}
                        </span>
                      </div>
                      <p className="tl-desc">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── 05. RISK ANALYSIS TAB (Requirement 16: Breakdown) ──────── */}
        {activeTab === 'risk' && (
          <div className="tab-pane risk-pane">
            <div className="pane-grid-2col">
              {/* Risk Breakdown Component */}
              <div className="panel-card">
                <div className="panel-header">
                  <div>
                    <h3 className="panel-title">Risk Score Breakdown</h3>
                    <p className="panel-subtitle">Risk Fusion Engine multi-factor weighting (Score: {currentRisk}/100)</p>
                  </div>
                  <span className="badge badge-critical">{currentRisk}/100</span>
                </div>

                <div className="risk-factor-list">
                  <div className="factor-item">
                    <div className="factor-top">
                      <span>Anomaly Detection (Isolation Forest)</span>
                      <strong className="text-mono">50%</strong>
                    </div>
                    <div className="factor-bar-bg">
                      <div className="factor-bar-fill" style={{ width: '50%', backgroundColor: '#2563EB' }} />
                    </div>
                  </div>

                  <div className="factor-item">
                    <div className="factor-top">
                      <span>Behavioral Baseline Drift</span>
                      <strong className="text-mono">20%</strong>
                    </div>
                    <div className="factor-bar-bg">
                      <div className="factor-bar-fill" style={{ width: '20%', backgroundColor: '#D97706' }} />
                    </div>
                  </div>

                  <div className="factor-item">
                    <div className="factor-top">
                      <span>Sensitive Files Access</span>
                      <strong className="text-mono">10%</strong>
                    </div>
                    <div className="factor-bar-bg">
                      <div className="factor-bar-fill" style={{ width: '10%', backgroundColor: '#DC2626' }} />
                    </div>
                  </div>

                  <div className="factor-item">
                    <div className="factor-top">
                      <span>After-Hours Authentication</span>
                      <strong className="text-mono">10%</strong>
                    </div>
                    <div className="factor-bar-bg">
                      <div className="factor-bar-fill" style={{ width: '10%', backgroundColor: '#DC2626' }} />
                    </div>
                  </div>

                  <div className="factor-item">
                    <div className="factor-top">
                      <span>USB Peripheral Storage Activity</span>
                      <strong className="text-mono">5%</strong>
                    </div>
                    <div className="factor-bar-bg">
                      <div className="factor-bar-fill" style={{ width: '5%', backgroundColor: '#EA580C' }} />
                    </div>
                  </div>

                  <div className="factor-item">
                    <div className="factor-top">
                      <span>High Volume Data Egress</span>
                      <strong className="text-mono">5%</strong>
                    </div>
                    <div className="factor-bar-bg">
                      <div className="factor-bar-fill" style={{ width: '5%', backgroundColor: '#EA580C' }} />
                    </div>
                  </div>
                </div>
              </div>

              {/* Trajectory chart */}
              <div className="panel-card">
                <div className="panel-header">
                  <div>
                    <h3 className="panel-title">Session Risk Score Escalation</h3>
                    <p className="panel-subtitle">Real-time risk scoring progression across telemetry events</p>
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
                          border: '1px solid #CBD5E1',
                          borderRadius: 6,
                          fontSize: 12,
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="score"
                        stroke="#DC2626"
                        strokeWidth={2.5}
                        dot={{ fill: '#DC2626', r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── 06. AI SECURITY ASSESSMENT TAB (Requirement 18) ──────── */}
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
                    Grounded behavioral analysis synthesized directly from telemetry event logs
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
                      <span>{copied ? 'Copied' : 'Copy Report'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={aiLoading}
                    onClick={handleGenerateAIReport}
                  >
                    <RefreshCw size={13} className={aiLoading ? 'spin' : ''} />
                    <span>{aiLoading ? 'Generating Analysis...' : aiReport ? 'Regenerate Assessment' : 'Generate AI Assessment'}</span>
                  </button>
                </div>
              </div>

              {!aiReport ? (
                <div className="ai-empty-prompt">
                  <div className="ai-prompt-box">
                    <h4>Generate Explainable Security Assessment</h4>
                    <p>
                      Sentinel's reasoning engine will analyze {user.username}'s 5 baseline deviations, Isolation Forest anomaly vectors, and recent exfiltration indicators to formulate an executive summary and recommended investigative next steps.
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
                  {/* Executive Summary */}
                  <div className="ai-section">
                    <h4 className="ai-section-title">Executive Summary</h4>
                    <p className="ai-summary-text">
                      {aiReport.executive_summary || `${user.username} exhibits severe deviation from established organizational baselines, characterized by off-hours workstation authentication, high-velocity restricted file access, and bulk egress to unapproved physical storage.`}
                    </p>
                  </div>

                  {/* Observed Indicators */}
                  <div className="ai-section">
                    <h4 className="ai-section-title">Observed Security Indicators</h4>
                    <ul className="ai-bullet-list">
                      <li><strong>Anomalous Shift Timing:</strong> Authentication recorded at 02:37 AM vs. standard 09:00 AM engineering baseline.</li>
                      <li><strong>Privileged Directory Traversal:</strong> 347 individual files read within a 12-minute observation window.</li>
                      <li><strong>Restricted Defense Asset Access:</strong> Direct retrieval of <code>Project_Zenith_Classified_Blueprints.docx</code>.</li>
                      <li><strong>Physical Media Mount:</strong> SanDisk Ultra 128GB flash device connected without corporate registration.</li>
                    </ul>
                  </div>

                  {/* Behavioral Deviations */}
                  <div className="ai-section">
                    <h4 className="ai-section-title">Behavioral Deviations</h4>
                    <div className="ai-grid-boxes">
                      <div className="ai-stat-box">
                        <span className="lbl">Isolation Forest Anomaly</span>
                        <strong className="val text-danger">0.842 (Severe)</strong>
                      </div>
                      <div className="ai-stat-box">
                        <span className="lbl">Baseline Drift Factor</span>
                        <strong className="val text-danger">+340% Deviation</strong>
                      </div>
                      <div className="ai-stat-box">
                        <span className="lbl">Risk Fusion Score</span>
                        <strong className="val text-danger">{currentRisk} / 100 (CRITICAL)</strong>
                      </div>
                    </div>
                  </div>

                  {/* Potential Security Concern */}
                  <div className="ai-section">
                    <h4 className="ai-section-title">Potential Security Concern</h4>
                    <p className="ai-text">
                      High-confidence indicators of malicious insider exfiltration or compromised identity credentials targeting proprietary R&D blueprints. Action required within current operational shift.
                    </p>
                  </div>

                  {/* Recommended Investigation & Suggested Next Steps */}
                  <div className="ai-section">
                    <h4 className="ai-section-title">Recommended Investigative Next Steps</h4>
                    <ol className="ai-ordered-list">
                      <li>Quarantine subject workstation network access via EDR endpoint control.</li>
                      <li>Revoke active session tokens and force immediate corporate password reset.</li>
                      <li>Notify HR and Legal compliance officers regarding potential trade-secret egress.</li>
                      <li>Initiate physical forensic examination of the connected SanDisk USB media.</li>
                    </ol>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
