import { useState, useEffect } from 'react';
import { 
  BookOpen, 
  GitBranch, 
  CheckSquare, 
  Cloud, 
  LifeBuoy, 
  UserCheck, 
  ExternalLink,
  CheckCircle2,
  Lock,
  Layers
} from 'lucide-react';
import api from '../api/client';
import { PageTransition } from '../components/ui/EnterpriseUI';
import './EmployeeResources.css';

interface ResourceItem {
  id: string;
  title: string;
  category: string;
  description: string;
  icon: string;
  url: string;
  badge: string;
}

export default function EmployeeResourcesPage() {
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const fetchResources = async () => {
      try {
        const res = await api.get('/employee/resources');
        setResources(res.data);
      } catch (err) {
        console.error('Failed to load corporate resources:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchResources();
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleAccessResource = async (resItem: ResourceItem) => {
    try {
      await api.post('/employee/telemetry/event', {
        event_type: 'RESOURCE_ACCESS',
        resource: resItem.title,
        resource_type: 'service',
        action: 'access',
        sensitivity: resItem.badge === 'Confidential' ? 'high' : 'medium',
        metadata: {
          category: resItem.category,
          target_url: resItem.url,
        },
      });
      showToast(`Authenticated access to: ${resItem.title}`);
    } catch (err) {
      console.warn('Resource telemetry notice:', err);
    }
  };

  const renderIcon = (iconName: string) => {
    switch (iconName) {
      case 'book':
        return <BookOpen size={22} className="res-icon blue" />;
      case 'code':
        return <GitBranch size={22} className="res-icon indigo" />;
      case 'check-square':
        return <CheckSquare size={22} className="res-icon emerald" />;
      case 'cloud':
        return <Cloud size={22} className="res-icon cyan" />;
      case 'life-buoy':
        return <LifeBuoy size={22} className="res-icon amber" />;
      case 'user-check':
        return <UserCheck size={22} className="res-icon purple" />;
      default:
        return <Layers size={22} className="res-icon blue" />;
    }
  };

  return (
    <PageTransition className="emp-res-root">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="emp-toast">
          <CheckCircle2 size={16} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="emp-page-header">
        <div>
          <h1 className="emp-page-title">Enterprise Resources</h1>
          <p className="emp-page-subtitle">
            Single Sign-On connected corporate services, development platforms, and department hubs.
          </p>
        </div>
        <div className="emp-sso-notice">
          <Lock size={14} />
          <span>SSO Session Active</span>
        </div>
      </div>

      {/* Resources Cards Grid */}
      {loading ? (
        <div className="emp-res-loading">Loading enterprise services directory...</div>
      ) : (
        <div className="emp-res-grid">
          {resources.map((item) => (
            <div key={item.id} className="emp-res-card">
              <div className="emp-res-card-top">
                <div className="emp-res-icon-wrap">
                  {renderIcon(item.icon)}
                </div>
                <span className="emp-res-badge">{item.badge}</span>
              </div>

              <div className="emp-res-content">
                <span className="emp-res-category">{item.category}</span>
                <h3 className="emp-res-title">{item.title}</h3>
                <p className="emp-res-desc">{item.description}</p>
              </div>

              <div className="emp-res-card-footer">
                <span className="emp-res-url">{item.url}</span>
                <button
                  type="button"
                  className="emp-res-btn"
                  onClick={() => handleAccessResource(item)}
                >
                  <span>Launch</span>
                  <ExternalLink size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </PageTransition>
  );
}
