import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  FileText, 
  FolderGit2, 
  Layers, 
  Clock, 
  ArrowRight, 
  ShieldCheck, 
  Sparkles,
  ExternalLink,
  CheckCircle2,
  Bell
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import api from '../api/client';
import { PageTransition } from '../components/ui/EnterpriseUI';
import './EmployeeDashboard.css';

interface ActivityItem {
  id: number;
  event_type: string;
  resource: string;
  action: string;
  timestamp: string;
}

interface EmployeeProfile {
  employee_id: string;
  name: string;
  email: string;
  department: string;
  role: string;
}

export default function EmployeeDashboardPage() {
  const { username } = useAuth();
  const [profile, setProfile] = useState<EmployeeProfile | null>(null);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [profRes, actRes] = await Promise.all([
          api.get('/employee/profile'),
          api.get('/employee/activity?limit=6')
        ]);
        setProfile(profRes.data);
        setActivities(actRes.data);
      } catch (err) {
        console.error('Failed to load employee dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const formatTime = (isoString?: string) => {
    if (!isoString) return 'Just now';
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return isoString;
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <PageTransition className="emp-dash-root">
      {/* Top Welcome Banner */}
      <section className="emp-welcome-banner">
        <div className="emp-welcome-text">
          <div className="emp-welcome-badge">
            <Sparkles size={14} />
            <span>Corporate Intranet Portal</span>
          </div>
          <h1 className="emp-welcome-title">
            {getGreeting()}, {profile?.name || username || 'Staff Member'}
          </h1>
          <p className="emp-welcome-subtitle">
            Welcome to the Sentinel Enterprise Workspace. Access company documentation, collaborate with team resources, and review your workspace actions below.
          </p>
        </div>

        <div className="emp-welcome-meta">
          <div className="emp-meta-item">
            <span className="emp-meta-label">Employee ID</span>
            <span className="emp-meta-val">{profile?.employee_id || username || 'U102'}</span>
          </div>
          <div className="emp-meta-item">
            <span className="emp-meta-label">Department</span>
            <span className="emp-meta-val">{profile?.department || 'Engineering'}</span>
          </div>
          <div className="emp-meta-item">
            <span className="emp-meta-label">Assigned Role</span>
            <span className="emp-meta-val">{profile?.role || 'Staff Member'}</span>
          </div>
        </div>
      </section>

      {/* Main Grid: Quick Access & Security Notice */}
      <div className="emp-dash-grid">
        {/* Left Column: Quick Access & Recent Activity */}
        <div className="emp-dash-main-col">
          {/* Quick Access Section */}
          <section className="emp-dash-section">
            <div className="emp-section-header">
              <h2 className="emp-section-title">Quick Access</h2>
              <span className="emp-section-subtitle">Frequently accessed intranet modules</span>
            </div>

            <div className="emp-quick-grid">
              <Link to="/employee/documents" className="emp-quick-card">
                <div className="emp-quick-icon-wrap blue">
                  <FileText size={22} />
                </div>
                <div className="emp-quick-info">
                  <h3 className="emp-quick-heading">Documents</h3>
                  <p className="emp-quick-desc">Search and review project specs, policy briefs, and company reports.</p>
                </div>
                <span className="emp-quick-arrow">
                  <ArrowRight size={16} />
                </span>
              </Link>

              <Link to="/employee/resources" className="emp-quick-card">
                <div className="emp-quick-icon-wrap indigo">
                  <FolderGit2 size={22} />
                </div>
                <div className="emp-quick-info">
                  <h3 className="emp-quick-heading">Project Resources</h3>
                  <p className="emp-quick-desc">Enterprise GitLab, sprint boards, and technical architecture repos.</p>
                </div>
                <span className="emp-quick-arrow">
                  <ArrowRight size={16} />
                </span>
              </Link>

              <Link to="/employee/resources" className="emp-quick-card">
                <div className="emp-quick-icon-wrap emerald">
                  <Layers size={22} />
                </div>
                <div className="emp-quick-info">
                  <h3 className="emp-quick-heading">Company Resources</h3>
                  <p className="emp-quick-desc">Corporate Wiki, HR benefits, IT service desk, and cloud drives.</p>
                </div>
                <span className="emp-quick-arrow">
                  <ArrowRight size={16} />
                </span>
              </Link>

              <Link to="/employee/activity" className="emp-quick-card">
                <div className="emp-quick-icon-wrap amber">
                  <Clock size={22} />
                </div>
                <div className="emp-quick-info">
                  <h3 className="emp-quick-heading">My Activity</h3>
                  <p className="emp-quick-desc">Review your personal audit trail and recent resource interactions.</p>
                </div>
                <span className="emp-quick-arrow">
                  <ArrowRight size={16} />
                </span>
              </Link>
            </div>
          </section>

          {/* Recent Activity Section */}
          <section className="emp-dash-section">
            <div className="emp-section-header">
              <h2 className="emp-section-title">Recent Activity</h2>
              <Link to="/employee/activity" className="emp-section-link">
                View Full Log &rarr;
              </Link>
            </div>

            <div className="emp-activity-feed">
              {loading ? (
                <div className="emp-loading-box">Loading activity log...</div>
              ) : activities.length === 0 ? (
                <div className="emp-empty-box">
                  <Clock size={24} />
                  <span>No recent activity recorded yet today.</span>
                </div>
              ) : (
                activities.map((act) => (
                  <div key={act.id} className="emp-feed-item">
                    <span className="emp-feed-time">{formatTime(act.timestamp)}</span>
                    <div className="emp-feed-bullet" />
                    <div className="emp-feed-content">
                      <span className="emp-feed-action">
                        {act.action || act.event_type}
                      </span>
                      {act.resource && act.resource !== 'N/A' && (
                        <span className="emp-feed-resource">
                          {act.resource}
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Right Column: Corporate Notices & Security Monitoring Panel */}
        <aside className="emp-dash-side-col">
          {/* Security Monitoring Notice Card */}
          <div className="emp-side-card monitoring-card">
            <div className="emp-side-card-header">
              <div className="emp-monitoring-pill">
                <span className="pulse-dot" />
                <span>Active</span>
              </div>
              <ShieldCheck size={18} className="text-success" />
            </div>
            <h3 className="emp-side-card-title">Security & Compliance Monitoring</h3>
            <p className="emp-side-card-text">
              Your activity on this corporate portal is monitored for internal compliance and workplace cybersecurity standards.
            </p>
            <div className="emp-side-card-meta">
              <span>Last synchronization:</span>
              <strong>Just now</strong>
            </div>
            <div className="emp-side-card-status-bar">
              <CheckCircle2 size={14} />
              <span>Identity Verified: {username || 'Staff'}</span>
            </div>
          </div>

          {/* Corporate Notices Card */}
          <div className="emp-side-card notice-card">
            <div className="emp-side-card-header">
              <div className="emp-notice-badge">
                <Bell size={13} />
                <span>Notice</span>
              </div>
              <span className="emp-notice-date">Today</span>
            </div>
            <h3 className="emp-notice-heading">Q3 Acceptable Use Policy Reminder</h3>
            <p className="emp-side-card-text">
              All staff members handling proprietary engineering blueprints or customer financial archives are reminded to ensure company devices remain on secure enterprise VPN networks.
            </p>
            <Link to="/employee/documents" className="emp-notice-action">
              <span>Review Security Policy Brief</span>
              <ExternalLink size={13} />
            </Link>
          </div>
        </aside>
      </div>
    </PageTransition>
  );
}
