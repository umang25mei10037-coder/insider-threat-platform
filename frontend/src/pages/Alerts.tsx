import { useEffect, useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Filter, Search, Eye, CheckCircle2, ShieldAlert } from 'lucide-react';
import api from '../api/client';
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

export default function AlertsPage() {
  const [searchParams] = useSearchParams();
  const initialSeverity = searchParams.get('severity') || 'All';

  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState(initialSeverity);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    api.get('/alerts/')
      .then((r) => setAlerts(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const markReviewed = async (id: number) => {
    try {
      await api.patch(`/alerts/${id}`, { is_reviewed: true });
      setAlerts((prev) =>
        prev.map((a) => (a.id === id ? { ...a, is_reviewed: true } : a))
      );
    } catch {}
  };

  const getUserCode = (alert: AlertItem) => {
    // Canonical mapping: ID 3 is U102 (or derive from user_id)
    if (alert.user_id === 3 || alert.description?.includes('U102')) return 'U102';
    if (alert.user_id === 4) return 'U103';
    if (alert.user_id === 5) return 'U104';
    if (alert.user_id === 6) return 'U105';
    if (alert.user_id) return `U${100 + alert.user_id}`;
    return 'U102';
  };

  const filteredAlerts = useMemo(() => {
    return alerts.filter((a) => {
      const matchFilter = filter === 'All' || a.severity.toLowerCase() === filter.toLowerCase();
      const userCode = getUserCode(a).toLowerCase();
      const desc = (a.description || '').toLowerCase();
      const q = searchQuery.toLowerCase().trim();
      const matchSearch = !q || userCode.includes(q) || desc.includes(q);
      return matchFilter && matchSearch;
    });
  }, [alerts, filter, searchQuery]);

  const unreviewedCount = alerts.filter((a) => !a.is_reviewed).length;

  const formatTimestamp = (iso?: string) => {
    if (!iso) return 'Just now';
    try {
      const d = new Date(iso);
      return d.toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="alerts-root">
      {/* ── Breadcrumb & Page Header ────────────────────────────────── */}
      <div className="breadcrumb">
        <Link to="/dashboard">Sentinel</Link>
        <span className="breadcrumb-separator">/</span>
        <span className="breadcrumb-current">Security Alerts</span>
      </div>

      <header className="page-header">
        <div className="page-header-text">
          <h1>Security Alerts</h1>
          <p>Review unusual activity requiring investigation and mitigation across enterprise users.</p>
        </div>
        <div className="alerts-unreviewed-badge">
          <ShieldAlert size={15} className={unreviewedCount > 0 ? 'text-danger' : 'text-success'} />
          <span>{unreviewedCount > 0 ? `${unreviewedCount} Open Alerts Pending Review` : 'All Alerts Reviewed'}</span>
        </div>
      </header>

      {/* ── Filter Bar & Search ─────────────────────────────────────── */}
      <div className="alerts-toolbar">
        <div className="alerts-search-box">
          <Search size={15} className="alerts-search-icon" />
          <input
            type="text"
            className="alerts-search-input"
            placeholder="Search employee or alert description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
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
        {loading ? (
          <div className="alerts-loading-state">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="skeleton" style={{ height: 50, margin: '8px 16px' }} />
            ))}
          </div>
        ) : filteredAlerts.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <CheckCircle2 size={24} style={{ color: 'var(--success)' }} />
            </div>
            <h3>No Active Alerts Found</h3>
            <p>All monitored employee activities are currently within configured baseline thresholds.</p>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '100px' }}>Severity</th>
                <th style={{ width: '100px' }}>Employee</th>
                <th>Alert / Incident Description</th>
                <th style={{ width: '150px' }}>Detected At</th>
                <th style={{ width: '90px' }}>Risk</th>
                <th style={{ width: '100px' }}>Status</th>
                <th style={{ width: '140px', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredAlerts.map((item) => {
                const userCode = getUserCode(item);
                return (
                  <tr key={item.id}>
                    <td>
                      <span className={`badge badge-${item.severity.toLowerCase()}`}>
                        {item.severity}
                      </span>
                    </td>
                    <td>
                      <Link to={`/users/${userCode}`} className="alert-user-link">
                        <strong className="text-mono">{userCode}</strong>
                      </Link>
                    </td>
                    <td>
                      <div className="alert-desc-cell">
                        <span className="alert-desc-text">
                          {item.description || 'Behavioral drift anomaly exceeding baseline threshold'}
                        </span>
                      </div>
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
                        <Link
                          to={`/users/${userCode}`}
                          className="btn btn-primary btn-sm"
                          title={`Investigate ${userCode}`}
                        >
                          <Eye size={13} />
                          <span>Investigate</span>
                        </Link>
                        {!item.is_reviewed && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => markReviewed(item.id)}
                            title="Mark as reviewed"
                          >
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
    </div>
  );
}
