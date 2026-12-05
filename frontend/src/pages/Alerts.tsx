import { useEffect, useState, useMemo, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Filter,
  Search,
  Eye,
  CheckCircle2,
  ShieldAlert,
  AlertTriangle,
  Clock,
  X,
  User,
  Check,
} from 'lucide-react';
import api from '../api/client';
import KpiCard from '../components/KpiCard';
import {
  PageTransition,
  LoadingSkeleton,
  ErrorState,
  EmptyState,
  ConfirmDialog,
  RiskBadge,
} from '../components/ui/EnterpriseUI';
import {
  getDisplayName,
  resolveUsernameFromId,
  type DirectoryUser,
} from '../utils/userDirectory';
import './Alerts.css';

interface AlertItem {
  id: number;
  user_id: number | null;
  risk_score: number;
  severity: string;
  description: string | null;
  created_at: string;
  is_reviewed: boolean;
}

const SEVERITIES = ['All', 'Critical', 'High', 'Medium', 'Low'];

function inferAlertCategory(description?: string | null): string {
  const d = (description || '').toLowerCase();
  if (d.includes('usb') || d.includes('hardware') || d.includes('removable')) return 'Hardware / USB';
  if (d.includes('exfiltrat') || d.includes('transfer') || d.includes('export') || d.includes('download')) return 'Data Exfiltration';
  if (d.includes('login') || d.includes('off-hours') || d.includes('after-hours')) return 'Access Anomaly';
  if (d.includes('sensitive') || d.includes('blueprint') || d.includes('zenith') || d.includes('classified')) return 'Sensitive IP';
  return 'Behavioural Drift';
}

export default function AlertsPage() {
  const [searchParams] = useSearchParams();
  const initialSeverity = searchParams.get('severity') || 'All';
  const shouldReduceMotion = useReducedMotion();

  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [users, setUsers] = useState<DirectoryUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filter, setFilter] = useState(initialSeverity);
  const [employeeFilter, setEmployeeFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedAlert, setSelectedAlert] = useState<AlertItem | null>(null);
  const [confirmResolveAlert, setConfirmResolveAlert] = useState<AlertItem | null>(null);
  const [resolving, setResolving] = useState(false);

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [alRes, uRes] = await Promise.all([
        api.get('/alerts/'),
        api.get('/users/').catch(() => ({ data: [] })),
      ]);
      setAlerts(Array.isArray(alRes.data) ? alRes.data : []);
      if (Array.isArray(uRes.data)) setUsers(uRes.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load security alerts.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  const handleConfirmResolve = async () => {
    if (!confirmResolveAlert) return;
    setResolving(true);
    try {
      await api.patch(`/alerts/${confirmResolveAlert.id}`, { is_reviewed: true });
      setAlerts((prev) =>
        prev.map((a) => (a.id === confirmResolveAlert.id ? { ...a, is_reviewed: true } : a))
      );
      if (selectedAlert?.id === confirmResolveAlert.id) {
        setSelectedAlert({ ...selectedAlert, is_reviewed: true });
      }
      setConfirmResolveAlert(null);
    } catch {
      // keep dialog open if error
    } finally {
      setResolving(false);
    }
  };

  const employeeOptions = useMemo(() => {
    const codes = new Set<string>();
    alerts.forEach((a) => codes.add(resolveUsernameFromId(a.user_id, users, a.description)));
    return ['All', ...Array.from(codes).sort()];
  }, [alerts, users]);

  const filteredAlerts = useMemo(() => {
    return alerts.filter((a) => {
      const matchFilter = filter === 'All' || a.severity.toLowerCase() === filter.toLowerCase();
      const userCode = resolveUsernameFromId(a.user_id, users, a.description);
      const matchEmp = employeeFilter === 'All' || userCode === employeeFilter;
      const desc = (a.description || '').toLowerCase();
      const cat = inferAlertCategory(a.description).toLowerCase();
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        userCode.toLowerCase().includes(q) ||
        getDisplayName(userCode).toLowerCase().includes(q) ||
        desc.includes(q) ||
        cat.includes(q);
      return matchFilter && matchEmp && matchSearch;
    });
  }, [alerts, users, filter, employeeFilter, searchQuery]);

  const unreviewedCount = alerts.filter((a) => !a.is_reviewed).length;
  const criticalCount = alerts.filter((a) => a.severity.toLowerCase() === 'critical').length;
  const reviewedCount = alerts.filter((a) => a.is_reviewed).length;

  const formatTimestamp = (iso?: string) => {
    if (!iso) return 'Just now';
    try {
      return new Date(iso).toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  if (loading) {
    return <LoadingSkeleton cards={4} rows={5} />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={loadAlerts} />;
  }

  return (
    <PageTransition className="alerts-root">
      {/* ── Page Header ─────────────────────────────────────────────── */}
      <header className="page-header">
        <div className="page-header-text">
          <h1>Security Alerts</h1>
          <p>
            Triage, inspect, and resolve behavioural anomalies and insider threat escalations across the workforce.
          </p>
        </div>
        <div className="alerts-unreviewed-badge">
          <ShieldAlert size={15} className={unreviewedCount > 0 ? 'text-danger' : 'text-success'} />
          <span>
            {unreviewedCount > 0
              ? `${unreviewedCount} Open Alert${unreviewedCount === 1 ? '' : 's'} Pending Review`
              : 'All Alerts Reviewed'}
          </span>
        </div>
      </header>

      {/* ── Alert Overview KPI Strip ────────────────────────────────── */}
      <div className="alerts-kpi-grid">
        <KpiCard title="Total Alerts" value={alerts.length} icon={AlertTriangle} color="blue" subtitle="Logged incidents" />
        <KpiCard title="Open / Pending" value={unreviewedCount} icon={Clock} color="amber" subtitle="Awaiting analyst review" />
        <KpiCard title="Critical Severity" value={criticalCount} icon={ShieldAlert} color="red" subtitle="Score ≥ 80" />
        <KpiCard title="Resolved / Reviewed" value={reviewedCount} icon={CheckCircle2} color="green" subtitle="Mitigated or cleared" />
      </div>

      {/* ── Filter Bar & Search ─────────────────────────────────────── */}
      <div className="alerts-toolbar">
        <div className="alerts-search-box">
          <Search size={15} className="alerts-search-icon" />
          <input
            type="text"
            className="alerts-search-input"
            placeholder="Search employee, category, or alert description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="alerts-emp-filter">
          <User size={14} className="text-muted" />
          <select
            aria-label="Filter by employee"
            value={employeeFilter}
            onChange={(e) => setEmployeeFilter(e.target.value)}
            className="alerts-emp-select"
          >
            {employeeOptions.map((emp) => (
              <option key={emp} value={emp}>
                {emp === 'All' ? 'All Employees' : `${emp} — ${getDisplayName(emp)}`}
              </option>
            ))}
          </select>
        </div>

        <div className="alerts-filter-chips">
          <span className="filter-lead-label">
            <Filter size={13} />
            <span>Severity:</span>
          </span>
          {SEVERITIES.map((s) => {
            const count =
              s === 'All'
                ? alerts.length
                : alerts.filter((a) => a.severity.toLowerCase() === s.toLowerCase()).length;
            return (
              <button
                key={s}
                type="button"
                className={`filter-chip ${filter.toLowerCase() === s.toLowerCase() ? 'active' : ''}`}
                onClick={() => setFilter(s)}
              >
                <span>{s}</span>
                <span className="chip-badge">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Alerts Data Table ───────────────────────────────────────── */}
      <div className="data-table-container">
        {filteredAlerts.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            tone="success"
            title="No Matching Alerts"
            description="No security alerts matched your active severity, employee, or search filters."
          />
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '105px' }}>Severity</th>
                <th style={{ width: '130px' }}>Employee</th>
                <th style={{ width: '140px' }}>Category</th>
                <th>Alert Description</th>
                <th style={{ width: '145px' }}>Timestamp</th>
                <th style={{ width: '80px' }}>Risk</th>
                <th style={{ width: '100px' }}>Status</th>
                <th style={{ width: '180px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredAlerts.map((item) => {
                const userCode = resolveUsernameFromId(item.user_id, users, item.description);
                const category = inferAlertCategory(item.description);
                return (
                  <tr
                    key={item.id}
                    className={selectedAlert?.id === item.id ? 'alert-row-selected' : ''}
                  >
                    <td>
                      <RiskBadge severity={item.severity} />
                    </td>
                    <td>
                      <Link to={`/users/${userCode}`} className="alert-user-link">
                        <strong className="text-mono">{userCode}</strong>
                        <span className="alert-user-sub">{getDisplayName(userCode)}</span>
                      </Link>
                    </td>
                    <td>
                      <span className="badge badge-neutral">{category}</span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="alert-desc-trigger"
                        onClick={() => setSelectedAlert(item)}
                      >
                        {item.description || 'Behavioural drift anomaly exceeding baseline threshold'}
                      </button>
                    </td>
                    <td className="text-muted" style={{ fontSize: '0.775rem' }}>
                      {formatTimestamp(item.created_at)}
                    </td>
                    <td>
                      <strong className="text-mono text-danger" style={{ fontSize: '0.9rem' }}>
                        {item.risk_score}
                      </strong>
                      <span className="text-muted" style={{ fontSize: '0.7rem' }}>/100</span>
                    </td>
                    <td>
                      {item.is_reviewed ? (
                        <span className="badge badge-low">Reviewed</span>
                      ) : (
                        <span className="badge badge-critical">Open</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div className="alert-actions-cell">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setSelectedAlert(item)}
                          title="Inspect alert details"
                        >
                          <Eye size={13} />
                          <span>Details</span>
                        </button>
                        {!item.is_reviewed && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => setConfirmResolveAlert(item)}
                            title="Mark as reviewed"
                          >
                            <Check size={13} />
                            <span>Resolve</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* ── Detailed Alert Slide-Over / Modal ───────────────────────── */}
      <AnimatePresence>
        {selectedAlert && (
          <motion.div
            className="alert-detail-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.16 }}
            onClick={() => setSelectedAlert(null)}
          >
            <motion.aside
              className="alert-detail-drawer"
              initial={shouldReduceMotion ? false : { x: '100%' }}
              animate={{ x: 0 }}
              exit={shouldReduceMotion ? undefined : { x: '100%' }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="alert-drawer-header">
                <div>
                  <span className="text-mono text-muted" style={{ fontSize: '0.72rem' }}>
                    ALERT #{selectedAlert.id}
                  </span>
                  <h3>Incident Detail</h3>
                </div>
                <button
                  type="button"
                  className="ui-dialog-close"
                  onClick={() => setSelectedAlert(null)}
                  aria-label="Close detail panel"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="alert-drawer-body">
                <div className="alert-drawer-badges">
                  <RiskBadge severity={selectedAlert.severity} score={selectedAlert.risk_score} />
                  <span className="badge badge-neutral">
                    {inferAlertCategory(selectedAlert.description)}
                  </span>
                  <span className={`badge ${selectedAlert.is_reviewed ? 'badge-low' : 'badge-critical'}`}>
                    {selectedAlert.is_reviewed ? 'Reviewed' : 'Open'}
                  </span>
                </div>

                <div className="alert-drawer-section">
                  <h4>Alert Summary</h4>
                  <p>{selectedAlert.description || 'Behavioural drift anomaly exceeding baseline threshold.'}</p>
                </div>

                <div className="alert-drawer-meta-grid">
                  <div>
                    <span>Subject Employee</span>
                    <strong>
                      {resolveUsernameFromId(selectedAlert.user_id, users, selectedAlert.description)} (
                      {getDisplayName(resolveUsernameFromId(selectedAlert.user_id, users, selectedAlert.description))})
                    </strong>
                  </div>
                  <div>
                    <span>Detected Timestamp</span>
                    <strong>{formatTimestamp(selectedAlert.created_at)}</strong>
                  </div>
                </div>

                <div className="alert-drawer-section">
                  <h4>Action History</h4>
                  <div className="alert-history-list">
                    <div className="alert-history-item">
                      <span className="status-dot blue" />
                      <div>
                        <strong>Alert Generated by Risk Fusion Engine</strong>
                        <span>{formatTimestamp(selectedAlert.created_at)}</span>
                      </div>
                    </div>
                    {selectedAlert.is_reviewed && (
                      <div className="alert-history-item">
                        <span className="status-dot green" />
                        <div>
                          <strong>Marked Reviewed by SOC Operator</strong>
                          <span>Status updated to Reviewed</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="alert-drawer-footer">
                <Link
                  to={`/users/${resolveUsernameFromId(selectedAlert.user_id, users, selectedAlert.description)}`}
                  className="btn btn-secondary"
                >
                  <Eye size={14} />
                  <span>Open Employee Profile</span>
                </Link>
                {!selectedAlert.is_reviewed && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setConfirmResolveAlert(selectedAlert)}
                  >
                    <Check size={14} />
                    <span>Mark as Reviewed</span>
                  </button>
                )}
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Resolve Confirmation Dialog ─────────────────────────────── */}
      <ConfirmDialog
        open={Boolean(confirmResolveAlert)}
        title="Resolve Security Alert"
        description={`Mark Alert #${confirmResolveAlert?.id} as reviewed? This updates the investigation status in the SOC audit log.`}
        confirmLabel="Mark Reviewed"
        onConfirm={handleConfirmResolve}
        onCancel={() => setConfirmResolveAlert(null)}
        loading={resolving}
      />
    </PageTransition>
  );
}
