import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Filter, Search, Radio, Eye, CheckCircle2 } from 'lucide-react';
import api from '../api/client';
import './Activity.css';

interface ActivityItem {
  id: number;
  user_id: number;
  event_type: string;
  timestamp: string;
  details: string | null;
  risk_score: number;
}

const EVENT_TYPES = [
  { key: 'all', label: 'All Events' },
  { key: 'login', label: 'Logins' },
  { key: 'sensitive_file', label: 'Sensitive Files' },
  { key: 'usb', label: 'USB Devices' },
  { key: 'data_transfer', label: 'Data Transfers' },
  { key: 'file_access', label: 'File Access' },
  { key: 'alert', label: 'Security Alerts' },
];

export default function ActivityPage() {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    api.get('/activity/')
      .then((r) => setActivities(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const getUserCode = (userId: number, details?: string | null) => {
    if (userId === 3 || details?.includes('U102')) return 'U102';
    if (userId === 4) return 'U103';
    if (userId === 5) return 'U104';
    if (userId === 6) return 'U105';
    return `U${100 + userId}`;
  };

  const isLivePortalEvent = (details?: string | null) => {
    if (!details) return false;
    return (
      details.toLowerCase().includes('download') ||
      details.toLowerCase().includes('viewed') ||
      details.toLowerCase().includes('session') ||
      details.toLowerCase().includes('live') ||
      details.toLowerCase().includes('zenith')
    );
  };

  const filtered = useMemo(() => {
    return activities.filter((act) => {
      const matchCat = categoryFilter === 'all' || act.event_type.toLowerCase() === categoryFilter.toLowerCase();
      const userCode = getUserCode(act.user_id, act.details).toLowerCase();
      const desc = (act.details || '').toLowerCase();
      const q = searchQuery.toLowerCase().trim();
      const matchSearch = !q || userCode.includes(q) || desc.includes(q) || act.event_type.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [activities, categoryFilter, searchQuery]);

  const formatTimestamp = (iso: string) => {
    try {
      const d = new Date(iso);
      return d.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  const formatFullDate = (iso: string) => {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString([], {
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return '';
    }
  };

  return (
    <div className="activity-root">
      {/* ── Breadcrumb & Page Header ────────────────────────────────── */}
      <div className="breadcrumb">
        <Link to="/dashboard">Sentinel</Link>
        <span className="breadcrumb-separator">/</span>
        <span className="breadcrumb-current">Activity Audit Log</span>
      </div>

      <header className="page-header">
        <div className="page-header-text">
          <h1>Activity Audit Log</h1>
          <p>Continuous telemetry capturing employee logins, file accesses, hardware events, and risk escalations.</p>
        </div>
        <div className="activity-live-badge">
          <span className="live-pulse-dot" />
          <Radio size={14} className="text-primary" />
          <span>Live Ingestion Active</span>
        </div>
      </header>

      {/* ── Search & Filter Controls ────────────────────────────────── */}
      <div className="activity-toolbar">
        <div className="activity-search-box">
          <Search size={15} className="activity-search-icon" />
          <input
            type="text"
            className="activity-search-input"
            placeholder="Search activity by employee ID, resource name, or details..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="activity-filter-chips">
          <span className="filter-lead-label">
            <Filter size={13} />
            <span>Event:</span>
          </span>
          {EVENT_TYPES.map((t) => (
            <button
              key={t.key}
              type="button"
              className={`filter-chip ${categoryFilter === t.key ? 'active' : ''}`}
              onClick={() => setCategoryFilter(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Activity Table ─────────────────────────────────────────── */}
      <div className="data-table-container">
        {loading ? (
          <div style={{ padding: '24px 16px' }}>
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="skeleton" style={{ height: 48, margin: '8px 0' }} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <CheckCircle2 size={24} style={{ color: 'var(--success)' }} />
            </div>
            <h3>No Telemetry Events Recorded</h3>
            <p>No activity logs matched your active category filter or search terms.</p>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '130px' }}>Timestamp</th>
                <th style={{ width: '110px' }}>Employee</th>
                <th style={{ width: '140px' }}>Event Category</th>
                <th>Activity Description / Resource</th>
                <th style={{ width: '100px' }}>Risk Score</th>
                <th style={{ width: '120px' }}>Source</th>
                <th style={{ width: '110px', textAlign: 'right' }}>Investigate</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((act) => {
                const userCode = getUserCode(act.user_id, act.details);
                const isLive = isLivePortalEvent(act.details);
                const isCriticalRisk = act.risk_score >= 80;
                const isMediumRisk = act.risk_score >= 40 && act.risk_score < 80;

                return (
                  <tr key={act.id} className={isCriticalRisk ? 'row-highlight-danger' : ''}>
                    <td>
                      <div className="timestamp-cell">
                        <span className="time-primary text-mono">{formatTimestamp(act.timestamp)}</span>
                        <span className="date-secondary text-muted">{formatFullDate(act.timestamp)}</span>
                      </div>
                    </td>
                    <td>
                      <Link to={`/users/${userCode}`} className="activity-user-badge">
                        <span className="user-dot" />
                        <strong className="text-mono">{userCode}</strong>
                      </Link>
                    </td>
                    <td>
                      <span className={`badge ${
                        act.event_type.includes('sensitive') || act.event_type.includes('usb')
                          ? 'badge-warning'
                          : act.event_type.includes('alert')
                          ? 'badge-critical'
                          : 'badge-info'
                      }`}>
                        {act.event_type.replace('_', ' ')}
                      </span>
                    </td>
                    <td>
                      <span className="activity-detail-text">
                        {act.details || 'Standard user baseline operation recorded.'}
                      </span>
                    </td>
                    <td>
                      <div className="activity-risk-col">
                        <strong
                          className="text-mono"
                          style={{
                            color: isCriticalRisk
                              ? 'var(--critical)'
                              : isMediumRisk
                              ? 'var(--warning)'
                              : 'var(--success)',
                            fontSize: '0.9rem',
                          }}
                        >
                          {act.risk_score}
                        </strong>
                        <span className="text-muted" style={{ fontSize: '0.7rem' }}>/100</span>
                      </div>
                    </td>
                    <td>
                      {isLive ? (
                        <span className="source-tag source-live">
                          <span className="tag-dot live" />
                          <span>Portal Live</span>
                        </span>
                      ) : (
                        <span className="source-tag source-engine">
                          <span className="tag-dot engine" />
                          <span>Telemetry</span>
                        </span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <Link
                        to={`/users/${userCode}`}
                        className="btn btn-secondary btn-sm"
                        title={`Investigate ${userCode}`}
                      >
                        <Eye size={12} />
                        <span>Profile</span>
                      </Link>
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
