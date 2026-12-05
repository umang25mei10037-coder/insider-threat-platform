import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText, Download, Shield, Lock, HardDrive, LogOut,
  Folder, Search, BookOpen, Briefcase, Activity
} from 'lucide-react';
import api from '../api/client';
import { PageTransition } from '../components/ui/EnterpriseUI';
import './EmployeePortal.css';

interface DocItem {
  id: string;
  name: string;
  category: string;
  sensitivity: 'low' | 'medium' | 'high' | 'critical';
  size: string;
  sizeMb: number;
  description: string;
  updated: string;
}

const DOCUMENTS: DocItem[] = [
  {
    id: 'doc-1',
    name: 'Company_Holiday_Schedule_2026.pdf',
    category: 'Human Resources',
    sensitivity: 'low',
    size: '142 KB',
    sizeMb: 0.14,
    description: 'Corporate holiday and PTO schedule.',
    updated: '3 days ago',
  },
  {
    id: 'doc-2',
    name: 'Q3_Marketing_Strategy_Brief.docx',
    category: 'Marketing',
    sensitivity: 'low',
    size: '850 KB',
    sizeMb: 0.85,
    description: 'Quarterly brand outreach roadmap.',
    updated: '1 week ago',
  },
  {
    id: 'doc-3',
    name: 'IT_Security_Acceptable_Use_Policy.pdf',
    category: 'Security & Compliance',
    sensitivity: 'medium',
    size: '2.1 MB',
    sizeMb: 2.1,
    description: 'Workstation acceptable use guidelines.',
    updated: '2 weeks ago',
  },
  {
    id: 'doc-4',
    name: 'Customer_Financial_Ledger_Q4.xlsx',
    category: 'Finance',
    sensitivity: 'high',
    size: '48.5 MB',
    sizeMb: 48.5,
    description: 'Customer transactional ledgers.',
    updated: 'Yesterday',
  },
  {
    id: 'doc-5',
    name: 'Project_Zenith_Classified_Blueprints.docx',
    category: 'R&D / Defense',
    sensitivity: 'critical',
    size: '128 MB',
    sizeMb: 128.0,
    description: 'Proprietary algorithm specs and blueprints.',
    updated: 'Today',
  },
  {
    id: 'doc-6',
    name: 'Master_Employee_Payroll_and_SSN_Archive.csv',
    category: 'HR / Legal',
    sensitivity: 'critical',
    size: '15.2 MB',
    sizeMb: 15.2,
    description: 'Executive salaries and personal records.',
    updated: '5 hours ago',
  },
];

const EMPLOYEE_NAMES: Record<string, string> = {
  U102: 'John Doe',
  U103: 'Sarah Jenkins',
  U101: 'Alice Vance',
  U105: 'David Kim',
  U104: 'Marcus Brody',
};

export default function EmployeePortalPage() {
  const [currentUser, setCurrentUser] = useState<string>('U102');
  const [activeTab, setActiveTab] = useState<'home' | 'documents' | 'resources' | 'activity'>('home');
  const [selectedDoc, setSelectedDoc] = useState<DocItem | null>(null);
  const [sessionId, setSessionId] = useState<string>(() => 'portal-' + Math.random().toString(36).substring(2, 9));
  const [activityLog, setActivityLog] = useState<Array<{ msg: string; time: string; type: string }>>([
    { msg: 'Signed in to corporate portal', time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), type: 'info' },
  ]);
  const [usbConnected, setUsbConnected] = useState<boolean>(false);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(true);
  const [showSecurityInfo, setShowSecurityInfo] = useState(false);
  const [docFilter, setDocFilter] = useState<string>('All');
  const [docSearch, setDocSearch] = useState('');

  const addLog = (msg: string, type: 'info' | 'warn' | 'threat') => {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setActivityLog((prev) => [{ msg, type, time }, ...prev.slice(0, 20)]);
  };

  const sendTelemetry = (
    eventType: string,
    resource?: string,
    sensitivity: string = 'low',
    action?: string,
    metadata?: any
  ) => {
    const payload = {
      user_id: currentUser,
      session_id: sessionId,
      event_type: eventType,
      resource: resource || 'Corporate Portal',
      resource_type: resource && resource.includes('.') ? 'document' : 'route',
      sensitivity: sensitivity.toLowerCase(),
      action: action || (eventType.includes('DOWNLOAD') ? 'download' : 'view'),
      metadata: metadata || {},
    };

    api.post('/telemetry/event', payload)
      .then((res) => {
        const { risk_score, severity, alert_generated } = res.data;
        if (alert_generated) {
          addLog(`Alert generated: ${eventType} (Risk: ${risk_score})`, 'threat');
        } else if (risk_score >= 60) {
          addLog(`${eventType}: Risk ${risk_score} (${severity})`, 'warn');
        } else {
          addLog(`${eventType}: Telemetry recorded`, 'info');
        }
      })
      .catch((err) => {
        addLog(`Telemetry failed: ${err.message}`, 'warn');
      });
  };

  const handleLogin = (user: string) => {
    setCurrentUser(user);
    const newSession = 'portal-' + Math.random().toString(36).substring(2, 9);
    setSessionId(newSession);
    setIsLoggedIn(true);

    api.post('/session/login', {
      user_id: user,
      session_id: newSession,
      ip_address: '192.168.1.104',
      user_agent: 'ApexCorp-Workstation/2026.1',
    }).then(() => {
      addLog(`Signed in as ${EMPLOYEE_NAMES[user] || user}`, 'info');
    });
  };

  const handleLogout = () => {
    api.post('/session/logout', {
      user_id: currentUser,
      session_id: sessionId,
    }).then(() => {
      addLog(`Signed out`, 'info');
      setIsLoggedIn(false);
    });
  };

  const handleViewDoc = (doc: DocItem) => {
    setSelectedDoc(doc);
    const eventType = doc.sensitivity === 'critical' || doc.sensitivity === 'high'
      ? 'SENSITIVE_RESOURCE_ACCESS'
      : 'FILE_ACCESS';
    sendTelemetry(eventType, doc.name, doc.sensitivity, 'view', { size_mb: doc.sizeMb });
    addLog(`Opened ${doc.name}`, 'info');
  };

  const handleDownloadDoc = (doc: DocItem) => {
    sendTelemetry('FILE_DOWNLOAD', doc.name, doc.sensitivity, 'download', {
      size_mb: doc.sizeMb,
      destination: usbConnected ? 'USB_External_Drive' : 'Local_Downloads',
    });
    addLog(`Downloaded ${doc.name} (${doc.size})`, doc.sensitivity === 'critical' ? 'threat' : 'info');
  };

  const handleToggleUsb = () => {
    const nextState = !usbConnected;
    setUsbConnected(nextState);
    if (nextState) {
      sendTelemetry('USB_ACTIVITY', 'SanDisk Ultra 128GB (USB-Mass-Storage)', 'high', 'insert', {
        device_name: 'SanDisk 128GB',
        vendor_id: '0781',
      });
      addLog('USB device connected: SanDisk 128GB', 'warn');
    } else {
      addLog('USB device safely ejected', 'info');
    }
  };

  const handleBulkExfiltration = () => {
    sendTelemetry('DATA_EXPORT', 'Full_Corporate_Repository_Backup.tar.gz', 'critical', 'export', {
      size_mb: 1200.0,
      destination: 'External USB Exfiltration Drive',
    });
    addLog('Download started: Project Zenith archive (1.2 GB)', 'threat');
  };

  const filteredDocs = DOCUMENTS.filter((doc) => {
    const matchesFilter = docFilter === 'All' ||
      (docFilter === 'Restricted' && (doc.sensitivity === 'critical' || doc.sensitivity === 'high')) ||
      doc.category.toLowerCase().includes(docFilter.toLowerCase());
    const matchesSearch = !docSearch || doc.name.toLowerCase().includes(docSearch.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const employeeName = EMPLOYEE_NAMES[currentUser] || currentUser;

  return (
    <PageTransition className="ep">
      {/* ── Portal Header ──────────────────────────────────────── */}
      <header className="ep-header">
        <div className="ep-header__left">
          <div className="ep-header__logo">
            <Shield size={18} />
            <span className="ep-header__brand">ApexCorp</span>
          </div>
          <nav className="ep-header__nav">
            <button className={`ep-header__tab ${activeTab === 'home' ? 'ep-header__tab--active' : ''}`} onClick={() => setActiveTab('home')}>
              Home
            </button>
            <button className={`ep-header__tab ${activeTab === 'documents' ? 'ep-header__tab--active' : ''}`} onClick={() => { setActiveTab('documents'); sendTelemetry('PAGE_VIEW', '/portal/documents', 'low', 'navigate'); }}>
              Documents
            </button>
            <button className={`ep-header__tab ${activeTab === 'resources' ? 'ep-header__tab--active' : ''}`} onClick={() => { setActiveTab('resources'); sendTelemetry('PAGE_VIEW', '/portal/resources', 'low', 'navigate'); }}>
              Resources
            </button>
            <button className={`ep-header__tab ${activeTab === 'activity' ? 'ep-header__tab--active' : ''}`} onClick={() => setActiveTab('activity')}>
              Activity
            </button>
          </nav>
        </div>
        <div className="ep-header__right">
          <button className="ep-header__security-badge" onClick={() => setShowSecurityInfo(!showSecurityInfo)}>
            <span className="ep-security-dot" />
            Security monitoring active
          </button>

          {/* Employee selector for demo */}
          <select
            value={currentUser}
            onChange={(e) => handleLogin(e.target.value)}
            className="ep-header__user-select"
          >
            <option value="U102">U102 — John Doe</option>
            <option value="U103">U103 — Sarah Jenkins</option>
            <option value="U101">U101 — Alice Vance</option>
            <option value="U105">U105 — David Kim</option>
            <option value="U104">U104 — Marcus Brody</option>
          </select>

          <div className="ep-header__user">
            <div className="ep-header__avatar">{employeeName[0]}</div>
            <span className="ep-header__name">{employeeName}</span>
          </div>

          {isLoggedIn ? (
            <button onClick={handleLogout} className="ep-header__logout" title="Sign out">
              <LogOut size={16} />
            </button>
          ) : (
            <button onClick={() => handleLogin(currentUser)} className="ep-btn ep-btn--primary" style={{ padding: '4px 12px', fontSize: '0.78rem' }}>
              Sign In
            </button>
          )}
        </div>
      </header>

      {/* Security Info Popover */}
      {showSecurityInfo && (
        <div className="ep-security-info">
          <div className="ep-security-info__header">
            <Shield size={16} />
            <strong>Security Monitoring</strong>
          </div>
          <p>Your activity on this portal is monitored for security and compliance purposes.</p>
          <div className="ep-security-info__row">
            <span>Telemetry status</span>
            <span className="ep-security-info__val"><span className="ep-security-dot" /> Connected</span>
          </div>
          <div className="ep-security-info__row">
            <span>Last sync</span>
            <span className="ep-security-info__val">Just now</span>
          </div>
        </div>
      )}

      {/* ── Main Content ───────────────────────────────────────── */}
      <main className="ep-main">
        {/* HOME TAB */}
        {activeTab === 'home' && (
          <div className="ep-home">
            <div className="ep-welcome">
              <h1 className="ep-welcome__title">Good morning, {employeeName.split(' ')[0]}</h1>
              <p className="ep-welcome__sub">Welcome back. Here's what's available to you today.</p>
            </div>

            <div className="ep-quick-grid">
              <div className="ep-quick-card" onClick={() => setActiveTab('documents')}>
                <Folder size={20} className="ep-quick-card__icon" />
                <h3 className="ep-quick-card__title">Documents</h3>
                <p className="ep-quick-card__desc">Browse company documents</p>
              </div>
              <div className="ep-quick-card" onClick={() => { setActiveTab('resources'); sendTelemetry('PAGE_VIEW', '/portal/resources', 'low', 'navigate'); }}>
                <Briefcase size={20} className="ep-quick-card__icon" />
                <h3 className="ep-quick-card__title">Projects</h3>
                <p className="ep-quick-card__desc">Access project resources</p>
              </div>
              <div className="ep-quick-card" onClick={() => { setActiveTab('resources'); sendTelemetry('PAGE_VIEW', '/portal/resources', 'low', 'navigate'); }}>
                <BookOpen size={20} className="ep-quick-card__icon" />
                <h3 className="ep-quick-card__title">Resources</h3>
                <p className="ep-quick-card__desc">Company tools and references</p>
              </div>
              <div className="ep-quick-card" onClick={() => setActiveTab('activity')}>
                <Activity size={20} className="ep-quick-card__icon" />
                <h3 className="ep-quick-card__title">Activity</h3>
                <p className="ep-quick-card__desc">View your recent activity</p>
              </div>
            </div>

            {/* Demo Simulation Section */}
            <div className="ep-demo-section">
              <h3 className="ep-section-title">Security Simulation</h3>
              <p className="ep-section-desc">For demonstration purposes</p>
              <div className="ep-demo-actions">
                <button onClick={handleBulkExfiltration} className="ep-btn ep-btn--secondary">
                  <Download size={15} /> Download Project Zenith
                </button>
                <button onClick={handleToggleUsb} className={`ep-btn ${usbConnected ? 'ep-btn--warning' : 'ep-btn--secondary'}`}>
                  <HardDrive size={15} /> {usbConnected ? 'Disconnect USB Device' : 'Connect USB Device'}
                </button>
              </div>
              <p className="ep-demo-note">These actions generate security telemetry for the Sentinel demonstration environment.</p>
            </div>
          </div>
        )}

        {/* DOCUMENTS TAB */}
        {activeTab === 'documents' && (
          <div className="ep-documents">
            <div className="ep-page-header">
              <h1 className="ep-page-title">Documents</h1>
              <div className="ep-doc-search">
                <Search size={14} />
                <input
                  type="text"
                  placeholder="Search documents..."
                  value={docSearch}
                  onChange={(e) => setDocSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="ep-doc-filters">
              {['All', 'Projects', 'Policies', 'Reports', 'Restricted'].map((f) => (
                <button
                  key={f}
                  className={`ep-filter-btn ${docFilter === f ? 'ep-filter-btn--active' : ''}`}
                  onClick={() => setDocFilter(f)}
                >
                  {f}
                </button>
              ))}
            </div>

            <div className="ep-doc-table">
              <table>
                <thead>
                  <tr>
                    <th style={{ width: '40px' }}></th>
                    <th>Document</th>
                    <th>Category</th>
                    <th>Updated</th>
                    <th style={{ width: '120px', textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDocs.map((doc) => {
                    const isRestricted = doc.sensitivity === 'critical' || doc.sensitivity === 'high';
                    return (
                      <tr key={doc.id}>
                        <td>
                          {isRestricted ? (
                            <Lock size={14} style={{ color: '#DC2626' }} />
                          ) : (
                            <FileText size={14} style={{ color: '#64748B' }} />
                          )}
                        </td>
                        <td>
                          <div className="ep-doc-name">{doc.name.replace(/_/g, ' ').replace(/\.\w+$/, '')}</div>
                          <div className="ep-doc-meta">{doc.size}</div>
                        </td>
                        <td className="ep-doc-category">{doc.category}</td>
                        <td className="ep-doc-date">{doc.updated}</td>
                        <td style={{ textAlign: 'right' }}>
                          <div className="ep-doc-actions">
                            <button onClick={() => handleViewDoc(doc)} className="ep-btn ep-btn--ghost">Open</button>
                            <button onClick={() => handleDownloadDoc(doc)} className="ep-btn ep-btn--ghost">
                              <Download size={12} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredDocs.length === 0 && (
                    <tr>
                      <td colSpan={5} className="ep-empty">No documents match your search.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {selectedDoc && (
              <div className="ep-doc-viewer">
                <div className="ep-doc-viewer__header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <FileText size={16} style={{ color: '#2563EB' }} />
                    <strong>{selectedDoc.name}</strong>
                  </div>
                  <button onClick={() => setSelectedDoc(null)} className="ep-btn ep-btn--ghost">Close</button>
                </div>
                <div className="ep-doc-viewer__body">
                  <p>Classification: <strong>{selectedDoc.sensitivity.toUpperCase()}</strong></p>
                  <p>{selectedDoc.description}</p>
                  <p style={{ fontSize: '0.78rem', color: '#64748B', marginTop: 8 }}>
                    Document content loaded. Security telemetry has been recorded.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* RESOURCES TAB */}
        {activeTab === 'resources' && (
          <div className="ep-resources">
            <div className="ep-page-header">
              <h1 className="ep-page-title">Project Resources</h1>
            </div>

            <div className="ep-resource-card">
              <h3>Project Zenith</h3>
              <p>Defense engineering project — classified documentation and technical resources.</p>
              <div className="ep-resource-files">
                <div className="ep-resource-file" onClick={() => handleViewDoc(DOCUMENTS[4])}>
                  <FileText size={16} style={{ color: '#2563EB' }} />
                  <div>
                    <div className="ep-resource-file__name">Project Zenith Specification</div>
                    <div className="ep-resource-file__meta">PDF · Updated today</div>
                  </div>
                  <button className="ep-btn ep-btn--ghost" onClick={(e) => { e.stopPropagation(); handleDownloadDoc(DOCUMENTS[4]); }}>Open</button>
                </div>
                <div className="ep-resource-file" onClick={() => handleViewDoc(DOCUMENTS[3])}>
                  <FileText size={16} style={{ color: '#2563EB' }} />
                  <div>
                    <div className="ep-resource-file__name">Financial Ledger Q4</div>
                    <div className="ep-resource-file__meta">XLSX · Updated yesterday</div>
                  </div>
                  <button className="ep-btn ep-btn--ghost" onClick={(e) => { e.stopPropagation(); handleDownloadDoc(DOCUMENTS[3]); }}>Open</button>
                </div>
              </div>
            </div>

            <div className="ep-resource-card">
              <h3>Company Policies</h3>
              <p>Corporate governance and compliance documentation.</p>
              <div className="ep-resource-files">
                <div className="ep-resource-file" onClick={() => handleViewDoc(DOCUMENTS[2])}>
                  <FileText size={16} style={{ color: '#64748B' }} />
                  <div>
                    <div className="ep-resource-file__name">IT Security Acceptable Use Policy</div>
                    <div className="ep-resource-file__meta">PDF · Updated 2 weeks ago</div>
                  </div>
                  <button className="ep-btn ep-btn--ghost" onClick={(e) => { e.stopPropagation(); handleViewDoc(DOCUMENTS[2]); }}>Open</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ACTIVITY TAB */}
        {activeTab === 'activity' && (
          <div className="ep-activity">
            <div className="ep-page-header">
              <h1 className="ep-page-title">Recent Activity</h1>
            </div>

            <div className="ep-timeline">
              {activityLog.map((log, i) => (
                <div key={i} className="ep-timeline__item">
                  <div className="ep-timeline__dot" />
                  <div className="ep-timeline__content">
                    <span className="ep-timeline__time">{log.time}</span>
                    <span className="ep-timeline__text">{log.msg}</span>
                  </div>
                </div>
              ))}
              {activityLog.length === 0 && (
                <div className="ep-empty" style={{ padding: 40 }}>No activity recorded yet.</div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* SOC Return Link */}
      <div className="ep-footer">
        <Link to="/dashboard" className="ep-footer__link">
          ← Return to SOC Console
        </Link>
      </div>
    </PageTransition>
  );
}
