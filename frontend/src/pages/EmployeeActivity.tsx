import { useState, useEffect } from 'react';
import { Clock, Filter, FileText, Compass, LogIn, LogOut, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import api from '../api/client';
import { PageTransition } from '../components/ui/EnterpriseUI';
import './EmployeeActivity.css';

interface ActivityRecord {
  id: number;
  event_type: string;
  resource: string;
  action: string;
  timestamp: string;
}

export default function EmployeeActivityPage() {
  const { username } = useAuth();
  const [activities, setActivities] = useState<ActivityRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('ALL');

  useEffect(() => {
    const fetchActivities = async () => {
      try {
        const res = await api.get('/employee/activity?limit=50');
        setActivities(res.data);
      } catch (err) {
        console.error('Failed to load employee activity log:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchActivities();
  }, []);

  const formatTimestamp = (iso?: string) => {
    if (!iso) return 'Recent';
    try {
      const d = new Date(iso);
      return d.toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  const getEventBadge = (type: string) => {
    const t = type.toUpperCase();
    if (t.includes('LOGIN')) {
      return (
        <span className="emp-badge-event green">
          <LogIn size={12} />
          <span>Session Sign-In</span>
        </span>
      );
    }
    if (t.includes('LOGOUT')) {
      return (
        <span className="emp-badge-event gray">
          <LogOut size={12} />
          <span>Session Sign-Out</span>
        </span>
      );
    }
    if (t.includes('DOWNLOAD')) {
      return (
        <span className="emp-badge-event blue">
          <FileText size={12} />
          <span>File Download</span>
        </span>
      );
    }
    if (t.includes('VIEW') || t.includes('DOCUMENT')) {
      return (
        <span className="emp-badge-event indigo">
          <FileText size={12} />
          <span>Document Access</span>
        </span>
      );
    }
    return (
      <span className="emp-badge-event slate">
        <Compass size={12} />
        <span>Resource Access</span>
      </span>
    );
  };

  const filtered = activities.filter((act) => {
    if (filterType === 'ALL') return true;
    if (filterType === 'DOCS') return act.event_type.includes('DOCUMENT') || act.event_type.includes('FILE');
    if (filterType === 'AUTH') return act.event_type.includes('LOGIN') || act.event_type.includes('LOGOUT');
    if (filterType === 'RESOURCES') return act.event_type.includes('RESOURCE');
    return true;
  });

  return (
    <PageTransition className="emp-act-root">
      {/* Page Header */}
      <div className="emp-page-header">
        <div>
          <h1 className="emp-page-title">Personal Workspace Activity</h1>
          <p className="emp-page-subtitle">
            Chronological audit trail of your authenticated sessions and documents accessed.
          </p>
        </div>
        <div className="emp-id-pill">
          <ShieldCheck size={14} />
          <span>Employee Identity: <strong>{username}</strong></span>
        </div>
      </div>

      {/* Filter bar */}
      <div className="emp-act-toolbar">
        <div className="emp-filter-group">
          <Filter size={15} className="text-secondary" />
          <span className="emp-filter-lbl">Filter Events:</span>
          <button
            type="button"
            className={`emp-filter-btn ${filterType === 'ALL' ? 'active' : ''}`}
            onClick={() => setFilterType('ALL')}
          >
            All Actions ({activities.length})
          </button>
          <button
            type="button"
            className={`emp-filter-btn ${filterType === 'DOCS' ? 'active' : ''}`}
            onClick={() => setFilterType('DOCS')}
          >
            Documents
          </button>
          <button
            type="button"
            className={`emp-filter-btn ${filterType === 'AUTH' ? 'active' : ''}`}
            onClick={() => setFilterType('AUTH')}
          >
            Sign-Ins / Sign-Outs
          </button>
          <button
            type="button"
            className={`emp-filter-btn ${filterType === 'RESOURCES' ? 'active' : ''}`}
            onClick={() => setFilterType('RESOURCES')}
          >
            Resources
          </button>
        </div>
      </div>

      {/* Activity Table */}
      <div className="emp-table-card">
        {loading ? (
          <div className="emp-table-loading">Loading personal activity records...</div>
        ) : filtered.length === 0 ? (
          <div className="emp-table-empty">
            <Clock size={32} />
            <p>No activity logged under this filter.</p>
          </div>
        ) : (
          <table className="emp-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Event Type</th>
                <th>Description / Resource</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.id}>
                  <td className="emp-time-cell">
                    <div className="emp-time-wrap">
                      <Clock size={13} className="text-muted" />
                      <span>{formatTimestamp(item.timestamp)}</span>
                    </div>
                  </td>
                  <td>{getEventBadge(item.event_type)}</td>
                  <td>
                    <div className="emp-resource-desc">
                      <span className="emp-act-title">{item.action || item.event_type}</span>
                      {item.resource && item.resource !== 'N/A' && (
                        <span className="emp-act-resource-tag">{item.resource}</span>
                      )}
                    </div>
                  </td>
                  <td>
                    <span className="emp-status-badge">
                      <CheckCircle2 size={13} />
                      <span>Recorded</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </PageTransition>
  );
}
