import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Search, Eye, Filter, ShieldAlert, UserCheck } from 'lucide-react';
import api from '../api/client';
import './Users.css';

interface UserItem {
  id: number;
  username: string;
  email: string;
  is_active: boolean;
  is_admin: boolean;
  department?: string;
  role?: string;
}

// User threat metadata mapped for demonstration fidelity
const THREAT_METADATA: Record<string, { riskScore: number; severity: string; status: string; dept: string; role: string }> = {
  u102: { riskScore: 92, severity: 'critical', status: 'Under Investigation', dept: 'Engineering', role: 'Senior Systems Architect' },
  u103: { riskScore: 48, severity: 'medium', status: 'Elevated Watchlist', dept: 'Finance', role: 'Financial Analyst' },
  u104: { riskScore: 19, severity: 'low', status: 'Nominal Baseline', dept: 'Operations', role: 'Logistics Manager' },
  u105: { riskScore: 12, severity: 'low', status: 'Nominal Baseline', dept: 'Engineering', role: 'DevOps Engineer' },
  admin: { riskScore: 5, severity: 'low', status: 'SOC Administrator', dept: 'Security Operations', role: 'Security Admin' },
  analyst: { riskScore: 5, severity: 'low', status: 'SOC Operator', dept: 'Security Operations', role: 'Tier 2 Analyst' },
};

export default function UsersPage() {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [riskFilter, setRiskFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/users/')
      .then((r) => setUsers(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const getThreatMeta = (username: string) => {
    const key = username.toLowerCase();
    return THREAT_METADATA[key] || {
      riskScore: 15,
      severity: 'low',
      status: 'Nominal Baseline',
      dept: 'General',
      role: 'Staff Member',
    };
  };

  const departments = useMemo(() => {
    const set = new Set<string>(['All']);
    users.forEach((u) => {
      const meta = getThreatMeta(u.username);
      set.add(u.department || meta.dept);
    });
    return Array.from(set);
  }, [users]);

  const filtered = useMemo(() => {
    return users.filter((u) => {
      const meta = getThreatMeta(u.username);
      const dept = u.department || meta.dept;
      const q = search.toLowerCase().trim();

      const matchesSearch =
        !q ||
        u.username.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        dept.toLowerCase().includes(q) ||
        (u.role || meta.role).toLowerCase().includes(q);

      const matchesDept = deptFilter === 'All' || dept.toLowerCase() === deptFilter.toLowerCase();

      const matchesRisk =
        riskFilter === 'All' ||
        (riskFilter === 'HighRisk' && (meta.severity === 'critical' || meta.severity === 'high')) ||
        (riskFilter === 'Normal' && (meta.severity === 'low' || meta.severity === 'medium'));

      return matchesSearch && matchesDept && matchesRisk;
    });
  }, [users, search, deptFilter, riskFilter]);

  const highRiskCount = users.filter((u) => {
    const m = getThreatMeta(u.username);
    return m.severity === 'critical' || m.severity === 'high';
  }).length;

  return (
    <div className="users-root">
      {/* ── Breadcrumb & Page Header ────────────────────────────────── */}
      <div className="breadcrumb">
        <Link to="/dashboard">Sentinel</Link>
        <span className="breadcrumb-separator">/</span>
        <span className="breadcrumb-current">Monitored Employees</span>
      </div>

      <header className="page-header">
        <div className="page-header-text">
          <h1>Monitored Employees</h1>
          <p>Inspect behavioral baselines, track real-time risk scores, and investigate suspicious activities.</p>
        </div>
        <div className="users-header-badge">
          <ShieldAlert size={15} className={highRiskCount > 0 ? 'text-danger' : 'text-success'} />
          <span>{highRiskCount > 0 ? `${highRiskCount} User Requiring Immediate Review` : 'All Users Nominal'}</span>
        </div>
      </header>

      {/* ── Filter Toolbar ─────────────────────────────────────────── */}
      <div className="users-toolbar">
        <div className="users-search-box">
          <Search size={15} className="users-search-icon" />
          <input
            type="text"
            className="users-search-input"
            placeholder="Search by ID, name, email or department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="users-filters-row">
          <div className="filter-group">
            <span className="filter-label">
              <Filter size={13} />
              <span>Dept:</span>
            </span>
            <select
              className="users-filter-select"
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
            >
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <span className="filter-label">Risk Tier:</span>
            <div className="filter-pills">
              <button
                type="button"
                className={`filter-pill ${riskFilter === 'All' ? 'active' : ''}`}
                onClick={() => setRiskFilter('All')}
              >
                All
              </button>
              <button
                type="button"
                className={`filter-pill ${riskFilter === 'HighRisk' ? 'active' : ''}`}
                onClick={() => setRiskFilter('HighRisk')}
              >
                High Risk
              </button>
              <button
                type="button"
                className={`filter-pill ${riskFilter === 'Normal' ? 'active' : ''}`}
                onClick={() => setRiskFilter('Normal')}
              >
                Normal
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Enterprise Users Table ─────────────────────────────────── */}
      <div className="data-table-container">
        {loading ? (
          <div style={{ padding: '24px 16px' }}>
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="skeleton" style={{ height: 48, margin: '8px 0' }} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <UserCheck size={24} style={{ color: 'var(--text-muted)' }} />
            </div>
            <h3>No Employee Accounts Found</h3>
            <p>No users matched your search criteria or active filters.</p>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '100px' }}>User ID</th>
                <th>Employee / Account</th>
                <th>Department & Role</th>
                <th style={{ width: '130px' }}>Risk Score</th>
                <th style={{ width: '150px' }}>Status</th>
                <th style={{ width: '130px', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((user) => {
                const meta = getThreatMeta(user.username);
                const dept = user.department || meta.dept;
                const role = user.role || meta.role;
                const isUnderInvest = meta.status === 'Under Investigation';

                return (
                  <tr key={user.id} className={isUnderInvest ? 'row-highlight-danger' : ''}>
                    <td>
                      <span className="text-mono" style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                        {user.username}
                      </span>
                    </td>
                    <td>
                      <div className="user-profile-cell">
                        <div className={`user-avatar ${isUnderInvest ? 'avatar-critical' : ''}`}>
                          {user.username.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="user-details-col">
                          <Link to={`/users/${user.username}`} className="user-name-link">
                            {user.username === 'U102' ? 'Elena Rostova (U102)' : user.username}
                          </Link>
                          <span className="user-email-text">{user.email}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="user-role-cell">
                        <span className="dept-text">{dept}</span>
                        <span className="role-text">{role}</span>
                      </div>
                    </td>
                    <td>
                      <div className="risk-score-cell">
                        <strong
                          className="text-mono"
                          style={{
                            fontSize: '0.95rem',
                            color:
                              meta.severity === 'critical'
                                ? 'var(--critical)'
                                : meta.severity === 'medium'
                                ? 'var(--warning)'
                                : 'var(--success)',
                          }}
                        >
                          {meta.riskScore}
                        </strong>
                        <span className="text-muted" style={{ fontSize: '0.7rem' }}>
                          /100
                        </span>
                        <span className={`badge badge-${meta.severity}`} style={{ marginLeft: 6 }}>
                          {meta.severity}
                        </span>
                      </div>
                    </td>
                    <td>
                      <span
                        className={`status-pill ${
                          isUnderInvest ? 'status-pill-critical' : 'status-pill-normal'
                        }`}
                      >
                        <span className="status-dot" />
                        <span>{meta.status}</span>
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <Link
                        to={`/users/${user.username}`}
                        className={`btn ${isUnderInvest ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                        title={`Investigate ${user.username}`}
                      >
                        <Eye size={13} />
                        <span>Investigate</span>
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
