import { useState, useEffect } from 'react';
import { User, Mail, Building, Briefcase, ShieldCheck, Clock, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import api from '../api/client';
import { PageTransition } from '../components/ui/EnterpriseUI';
import './EmployeeProfile.css';

interface ProfileData {
  employee_id: string;
  name: string;
  email: string;
  department: string;
  role: string;
  user_type: string;
  is_active: boolean;
  created_at?: string;
}

interface SessionData {
  session_id: string;
  login_time: string;
  logout_time?: string;
  status: string;
  duration_seconds?: number;
}

export default function EmployeeProfilePage() {
  const { username } = useAuth();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [sessions, setSessions] = useState<SessionData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfileAndSessions = async () => {
      try {
        const [profRes, sessRes] = await Promise.all([
          api.get('/employee/profile'),
          api.get('/employee/sessions')
        ]);
        setProfile(profRes.data);
        setSessions(sessRes.data);
      } catch (err) {
        console.error('Failed to load profile data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfileAndSessions();
  }, []);

  const formatDateTime = (iso?: string) => {
    if (!iso) return 'N/A';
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

  const formatDuration = (seconds?: number) => {
    if (!seconds) return 'Active now';
    const mins = Math.floor(seconds / 60);
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    return `${hrs}h ${mins % 60}m`;
  };

  return (
    <PageTransition className="emp-prof-root">
      {/* Page Header */}
      <div className="emp-page-header">
        <div>
          <h1 className="emp-page-title">Corporate Staff Profile</h1>
          <p className="emp-page-subtitle">
            Enterprise directory credentials, department assignments, and authenticated sessions.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="emp-prof-loading">Loading staff credentials...</div>
      ) : (
        <div className="emp-prof-grid">
          {/* Left Column: Profile Card */}
          <div className="emp-prof-card">
            <div className="emp-prof-card-header">
              <div className="emp-avatar-large">
                {(profile?.employee_id || username || 'U').substring(0, 2).toUpperCase()}
              </div>
              <div className="emp-prof-header-text">
                <h2 className="emp-prof-name">{profile?.name || username || 'Staff Member'}</h2>
                <span className="emp-prof-role">{profile?.role || 'Corporate Staff'}</span>
              </div>
              <div className="emp-status-pill">
                <CheckCircle2 size={13} />
                <span>Active Account</span>
              </div>
            </div>

            <div className="emp-prof-details">
              <div className="emp-detail-row">
                <div className="emp-detail-label">
                  <User size={15} />
                  <span>Employee ID</span>
                </div>
                <span className="emp-detail-value emp-code">{profile?.employee_id || username}</span>
              </div>

              <div className="emp-detail-row">
                <div className="emp-detail-label">
                  <Mail size={15} />
                  <span>Corporate Email</span>
                </div>
                <span className="emp-detail-value">{profile?.email || `${(username || 'u').toLowerCase()}@example.com`}</span>
              </div>

              <div className="emp-detail-row">
                <div className="emp-detail-label">
                  <Building size={15} />
                  <span>Department</span>
                </div>
                <span className="emp-detail-value">{profile?.department || 'Engineering'}</span>
              </div>

              <div className="emp-detail-row">
                <div className="emp-detail-label">
                  <Briefcase size={15} />
                  <span>Access Group</span>
                </div>
                <span className="emp-detail-value">{profile?.user_type || 'ROLE_EMPLOYEE'}</span>
              </div>

              <div className="emp-detail-row">
                <div className="emp-detail-label">
                  <ShieldCheck size={15} />
                  <span>Security Status</span>
                </div>
                <span className="emp-detail-value text-success">Compliant • Monitored</span>
              </div>
            </div>
          </div>

          {/* Right Column: Sessions History */}
          <div className="emp-sessions-card">
            <div className="emp-sessions-header">
              <div className="emp-sessions-title-wrap">
                <Clock size={18} className="text-primary" />
                <h3 className="emp-sessions-title">Recent Workstation Sessions</h3>
              </div>
              <span className="emp-sessions-subtitle">Past 10 logins</span>
            </div>

            <div className="emp-sessions-table-wrap">
              {sessions.length === 0 ? (
                <div className="emp-sessions-empty">
                  <span>No recorded historical sessions.</span>
                </div>
              ) : (
                <table className="emp-table">
                  <thead>
                    <tr>
                      <th>Session ID</th>
                      <th>Login Time</th>
                      <th>Duration</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sessions.map((sess, idx) => (
                      <tr key={sess.session_id || idx}>
                        <td className="emp-code-cell">{sess.session_id}</td>
                        <td>{formatDateTime(sess.login_time)}</td>
                        <td>{formatDuration(sess.duration_seconds)}</td>
                        <td>
                          <span className={`emp-sess-status ${sess.status?.toLowerCase()}`}>
                            {sess.status || 'Active'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </PageTransition>
  );
}
