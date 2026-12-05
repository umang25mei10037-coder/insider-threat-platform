import { useEffect, useState, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Filter, Search, Radio, Eye, CheckCircle2 } from 'lucide-react';
import api from '../api/client';
import { PageTransition, LoadingSkeleton, ErrorState, EmptyState } from '../components/ui/EnterpriseUI';
import { getDisplayName, resolveUsernameFromId, type DirectoryUser } from '../utils/userDirectory';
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
  const [users, setUsers] = useState<DirectoryUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadActivities = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [actRes, uRes] = await Promise.all([
        api.get('/activity/'),
        api.get('/users/').catch(() => ({ data: [] })),
      ]);
      setActivities(Array.isArray(actRes.data) ? actRes.data : []);
      if (Array.isArray(uRes.data)) setUsers(uRes.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load activity monitoring log.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  const isLivePortalEvent = (details?: string | null) => {
    if (!details) return false;
    const d = details.toLowerCase();
    return (
      d.includes('download') ||
      d.includes('viewed') ||
      d.includes('session') ||
      d.includes('live') ||
      d.includes('zenith')
    );
  };

  const filtered = useMemo(() => {
    return activities.filter((act) => {
      const matchCat =
        categoryFilter === 'all' ||
        act.event_type.toLowerCase().includes(categoryFilter.toLowerCase());
      const userCode = resolveUsernameFromId(act.user_id, users, act.details);
      const desc = (act.details || '').toLowerCase();
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        userCode.toLowerCase().includes(q) ||
        getDisplayName(userCode).toLowerCase().includes(q) ||
        desc.includes(q) ||
        act.event_type.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [activities, users, categoryFilter, searchQuery]);

  const formatTimestamp = (iso: string) => {
    try {
      return new Date(iso).toLocaleTimeString([], {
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
      return new Date(iso).toLocaleDateString([], {
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return '';
    }
  };

  if (loading) {
    return <LoadingSkeleton rows={6} />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={loadActivities} />;
  }

  return (
    <PageTransition className="activity-root">
      {/* ── Page Header ─────────────────────────────────────────────── */}
      <header className="page-header">
        <div className="page-header-text">
          <h1>Activity Monitoring</h1>
          <p>
            Continuous telemetry capturing employee logins, file accesses, hardware events, and risk escalations.
          </p>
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
            placeholder="Search activity by employee ID, name, resource, or details..."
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

      {/* ── Activity Table ──────────────────────────────────────────── */}
      <div className="data-table-container">
        {filtered.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            tone="success"
            title="No Telemetry Events Recorded"
            description="No activity logs matched your active category filter or search terms."
          />
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '130px' }}>Timestamp</th>
                <th style={{ width: '140px' }}>Employee</th>
                <th style={{ width: '145px' }}>Event Category</th>
                <th>Activity Description / Resource</th>
                <th style={{ width: '100px' }}>Risk Score</th>
                <th style={{ width: '120px' }}>Source</th>
                <th style={{ width: '110px', textAlign: 'right' }}>Investigate</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((act) => {
                const userCode = resolveUsernameFromId(act.user_id, users, act.details);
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
                      <span
                        className={`badge ${
                          act.event_type.includes('sensitive') || act.event_type.includes('usb')
                            ? 'badge-medium'
                            : act.event_type.includes('alert')
                            ? 'badge-critical'
                            : 'badge-info'
                        }`}
                      >
                        {act.event_type.replace(/_/g, ' ')}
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
    </PageTransition>
  );
}
