import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Play, RotateCcw, ChevronRight, ChevronLeft, CheckCircle2, AlertTriangle, Eye, ArrowRight } from 'lucide-react';
import api from '../api/client';
import { PageTransition, ConfirmDialog } from '../components/ui/EnterpriseUI';
import { getDisplayName } from '../utils/userDirectory';
import './Simulation.css';

interface SimEvent {
  step: number;
  event_type: string;
  description: string;
  risk_score: number;
  timestamp: string;
}

interface SimState {
  is_running: boolean;
  current_step: number;
  total_steps: number;
  risk_score: number;
  target_user: string;
  events: SimEvent[];
  started_at: string | null;
}

interface StageExplanation {
  stageNum: number;
  title: string;
  whatHappened: string;
  whatDetected: string;
  whyRiskIncreased: string;
}

const STAGE_EXPLANATIONS: Record<number, StageExplanation> = {
  1: {
    stageNum: 1,
    title: 'Suspicious Login Off-Hours',
    whatHappened: 'Elena Rostova (U102) authenticated into the corporate network remotely at 02:37 AM.',
    whatDetected: 'Login timestamp deviates significantly from the user baseline of 09:00 AM – 06:00 PM.',
    whyRiskIncreased: 'Off-hours authentication is a leading early indicator of credential compromise or covert exfiltration.',
  },
  2: {
    stageNum: 2,
    title: 'Mass File Directory Enumeration',
    whatHappened: 'User browsed and queried 347 proprietary engineering files in under 12 minutes.',
    whatDetected: 'Volume of file reads spiked to 10× typical baseline activity (usual: 20–60 files/day).',
    whyRiskIncreased: 'Unusual query volume triggers the Isolation Forest anomaly detector on behavioral drift.',
  },
  3: {
    stageNum: 3,
    title: 'Sensitive Intellectual Property Access',
    whatHappened: 'User accessed classified blueprints and documentation ("Project_Zenith_v3.docx").',
    whatDetected: 'Access pattern crossed clearance boundary into restricted core IP repositories.',
    whyRiskIncreased: 'Sensitive resource access combined with unusual volume immediately elevates threat severity to 61.',
  },
  4: {
    stageNum: 4,
    title: 'Removable Storage Hardware Attachment',
    whatHappened: 'An unauthorized USB mass storage drive ("SanDisk Extreme 128GB") was plugged into workstation.',
    whatDetected: 'Endpoint telemetry intercepted an unauthorized hardware device ID on a production workstation.',
    whyRiskIncreased: 'Hardware attachment following sensitive file queries strongly indicates preparation for physical exfiltration.',
  },
  5: {
    stageNum: 5,
    title: 'Bulk Data Exfiltration',
    whatHappened: '1.2 GB of encrypted compressed archives was written to the mounted USB drive.',
    whatDetected: 'Egress volume surged past the daily average transfer threshold (normal: ~45 MB).',
    whyRiskIncreased: 'Confirmed physical transfer of sensitive IP escalates risk score to 88 (High Threat).',
  },
  6: {
    stageNum: 6,
    title: 'Critical Threat Confirmation & Incident Alert',
    whatHappened: 'Multi-stage attack pattern completed: off-hours access, IP harvesting, and hardware exfiltration.',
    whatDetected: 'Risk Fusion Engine correlated all 5 atomic indicators into a confirmed insider threat vector.',
    whyRiskIncreased: 'Compound risk score reached 92/100, automatically generating a Critical SOC Incident and notifying analysts.',
  },
};

export default function SimulationPage() {
  const [state, setState] = useState<SimState>({
    is_running: false,
    current_step: 0,
    total_steps: 6,
    risk_score: 0,
    target_user: 'U102',
    events: [],
    started_at: null,
  });
  const [loading, setLoading] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  // Sync initial status
  useEffect(() => {
    api.get('/simulation/status')
      .then((res) => setState(res.data))
      .catch(() => {});
  }, []);

  const advanceStep = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.post('/simulation/start');
      setState(res.data);
    } catch {}
    setLoading(false);
  }, []);

  const previousStep = useCallback(async () => {
    if (state.current_step <= 1) {
      // Just reset to 0
      setLoading(true);
      try {
        const res = await api.post('/simulation/reset');
        setState(res.data);
      } catch {}
      setLoading(false);
      return;
    }

    setLoading(true);
    const targetStep = state.current_step - 1;
    try {
      await api.post('/simulation/reset');
      let curr = null;
      for (let i = 0; i < targetStep; i++) {
        const res = await api.post('/simulation/start');
        curr = res.data;
      }
      if (curr) setState(curr);
    } catch {}
    setLoading(false);
  }, [state.current_step]);

  const reset = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.post('/simulation/reset');
      setState(res.data);
    } catch {}
    setLoading(false);
  }, []);

  const autoPlay = useCallback(async () => {
    setLoading(true);
    try {
      const resetRes = await api.post('/simulation/reset');
      setState(resetRes.data);

      for (let i = 0; i < 6; i++) {
        await new Promise((r) => setTimeout(r, 700));
        const res = await api.post('/simulation/start');
        setState(res.data);
        if (res.data.current_step >= res.data.total_steps) break;
      }
    } catch {}
    setLoading(false);
  }, []);

  const currentStep = state.current_step;
  const currentExplanation = currentStep > 0 ? STAGE_EXPLANATIONS[currentStep] : null;

  const getRiskStatus = (score: number) => {
    if (score >= 80) return { label: 'CRITICAL', color: 'var(--critical)' };
    if (score >= 60) return { label: 'ATTENTION REQUIRED', color: 'var(--warning)' };
    if (score >= 30) return { label: 'ELEVATED RISK', color: 'var(--info)' };
    return { label: 'NORMAL', color: 'var(--success)' };
  };

  const riskStatus = getRiskStatus(state.risk_score);

  return (
    <PageTransition className="sim-root">
      {/* ── Page Header ─────────────────────────────────────────────── */}
      <header className="page-header">
        <div className="page-header-text">
          <h1>Threat Simulation</h1>
          <p>Run a controlled insider-threat scenario to demonstrate how Sentinel detects escalating risk.</p>
        </div>
        <div className="sim-header-actions">
          <span className="badge badge-medium">DEMONSTRATION SCENARIO</span>
          <Link to="/users/U102" className="btn btn-secondary btn-sm">
            <Eye size={13} />
            <span>Investigate Target {state.target_user}</span>
          </Link>
        </div>
      </header>

      {/* ── Stage Status & Stepper Banner ────────────────────────────── */}
      <div className="sim-control-card">
        <div className="sim-status-row">
          <div className="sim-metric-group">
            <span className="sim-label">Current Stage</span>
            <div className="sim-stage-num">
              <strong>Stage {currentStep}</strong>
              <span className="sim-total-steps">/ {state.total_steps}</span>
            </div>
            <span className="sim-subtext">
              {currentStep === 0
                ? 'Ready to begin simulation'
                : currentExplanation?.title || 'Scenario in progress'}
            </span>
          </div>

          <div className="sim-metric-group">
            <span className="sim-label">Target Employee</span>
            <div className="sim-target-user">
              <strong className="text-mono">{state.target_user}</strong>
              <span className="sim-target-name">{getDisplayName(state.target_user)}</span>
            </div>
            <span className="sim-subtext">Senior Analyst • Data &amp; Analytics</span>
          </div>

          <div className="sim-metric-group sim-risk-metric">
            <span className="sim-label">Risk Score</span>
            <div className="sim-risk-display">
              <strong className="sim-risk-number text-mono" style={{ color: riskStatus.color }}>
                {state.risk_score}
              </strong>
              <span className="sim-risk-denom">/ 100</span>
              <span
                className="sim-risk-pill"
                style={{
                  backgroundColor: `${riskStatus.color}15`,
                  color: riskStatus.color,
                  borderColor: `${riskStatus.color}40`,
                }}
              >
                {riskStatus.label}
              </span>
            </div>
            <span className="sim-subtext">Calculated via Isolation Forest & Risk Fusion</span>
          </div>
        </div>

        {/* 6-Stage Progress Stepper */}
        <div className="sim-stepper">
          {[1, 2, 3, 4, 5, 6].map((st) => {
            const isCompleted = currentStep >= st;
            const isCurrent = currentStep === st;
            return (
              <div
                key={st}
                className={`stepper-step ${isCompleted ? 'completed' : ''} ${isCurrent ? 'current' : ''}`}
              >
                <div className="stepper-circle">
                  {isCompleted && currentStep > st ? (
                    <CheckCircle2 size={13} />
                  ) : (
                    <span>{st}</span>
                  )}
                </div>
                <span className="stepper-title">
                  {st === 1 ? 'Login' : st === 2 ? 'File Query' : st === 3 ? 'Sensitive IP' : st === 4 ? 'USB Drive' : st === 5 ? 'Exfiltration' : 'Critical Alert'}
                </span>
              </div>
            );
          })}
        </div>

        {/* Control Buttons */}
        <div className="sim-buttons-toolbar">
          <div className="sim-left-controls">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={previousStep}
              disabled={loading || currentStep === 0}
            >
              <ChevronLeft size={14} />
              <span>Previous</span>
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={advanceStep}
              disabled={loading || currentStep >= state.total_steps}
            >
              <span>Next Stage</span>
              <ChevronRight size={14} />
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setConfirmReset(true)}
              disabled={loading || currentStep === 0}
            >
              <RotateCcw size={14} />
              <span>Reset Simulation</span>
            </button>
          </div>

          <div className="sim-right-controls">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={autoPlay}
              disabled={loading}
              title="Run full 6-stage sequence with timed pauses"
            >
              <Play size={13} />
              <span>Auto-Play Sequence</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── Explanation Cards (Requirement 19) ───────────────────────── */}
      {currentStep > 0 && currentExplanation ? (
        <div className="sim-explanation-grid">
          <div className="sim-explain-card">
            <div className="explain-card-header">
              <span className="explain-tag">01</span>
              <h3>What happened?</h3>
            </div>
            <p className="explain-card-body">{currentExplanation.whatHappened}</p>
          </div>

          <div className="sim-explain-card">
            <div className="explain-card-header">
              <span className="explain-tag">02</span>
              <h3>What did Sentinel detect?</h3>
            </div>
            <p className="explain-card-body">{currentExplanation.whatDetected}</p>
          </div>

          <div className="sim-explain-card">
            <div className="explain-card-header">
              <span className="explain-tag">03</span>
              <h3>Why did risk increase?</h3>
            </div>
            <p className="explain-card-body">{currentExplanation.whyRiskIncreased}</p>
          </div>
        </div>
      ) : (
        <div className="sim-empty-card">
          <AlertTriangle size={24} className="text-secondary" />
          <div className="sim-empty-text">
            <h3>Simulation Initialized at Baseline (Stage 0 / 6)</h3>
            <p>Click <strong>"Next Stage"</strong> to observe how Sentinel detects anomalous behavior and escalates threat scores in real time.</p>
          </div>
        </div>
      )}

      {/* ── Chronological Event Log ─────────────────────────────────── */}
      <div className="card">
        <div className="card-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h2 className="card-title">Scenario Event Timeline</h2>
            <p className="card-subtitle">Telemetry events executed and recorded during this simulation run.</p>
          </div>
          {currentStep >= state.total_steps && (
            <Link to="/users/U102" className="btn btn-primary btn-sm">
              <span>View Full U102 Incident Report</span>
              <ArrowRight size={13} />
            </Link>
          )}
        </div>

        <div className="data-table-container" style={{ border: 'none', borderRadius: 0 }}>
          {state.events.length === 0 ? (
            <div className="empty-state" style={{ padding: '36px 16px' }}>
              <p>No simulation events recorded yet. Advance to Stage 1 to begin the scenario.</p>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: '70px' }}>Step</th>
                  <th style={{ width: '130px' }}>Event Type</th>
                  <th>Observed Action / Telemetry Details</th>
                  <th style={{ width: '110px' }}>Risk Score</th>
                  <th style={{ width: '130px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {state.events.map((ev) => {
                  const isCrit = ev.risk_score >= 80;
                  return (
                    <tr key={ev.step} className={isCrit ? 'row-highlight-danger' : ''}>
                      <td>
                        <strong className="text-mono">#{ev.step}</strong>
                      </td>
                      <td>
                        <span className={`badge ${isCrit ? 'badge-critical' : 'badge-info'}`}>
                          {ev.event_type.replace('_', ' ')}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontSize: '0.825rem', color: 'var(--text-primary)', fontWeight: 500 }}>
                          {ev.description}
                        </span>
                      </td>
                      <td>
                        <strong
                          className="text-mono"
                          style={{
                            color: ev.risk_score >= 80 ? 'var(--critical)' : ev.risk_score >= 60 ? 'var(--warning)' : 'var(--primary)',
                            fontSize: '0.9rem',
                          }}
                        >
                          {ev.risk_score}
                        </strong>
                        <span className="text-muted" style={{ fontSize: '0.7rem' }}>/100</span>
                      </td>
                      <td>
                        <span className="badge badge-low">Processed</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
      <ConfirmDialog
        open={confirmReset}
        title="Reset Threat Simulation"
        description="Reset the 6-stage insider threat simulation back to Stage 0 baseline?"
        confirmLabel="Reset Simulation"
        tone="danger"
        loading={loading}
        onConfirm={async () => {
          await reset();
          setConfirmReset(false);
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </PageTransition>
  );
}
