import { useState, useEffect } from 'react';
import { 
  FileText, 
  Search, 
  Download, 
  Eye, 
  FileCode, 
  FileSpreadsheet, 
  ShieldAlert, 
  CheckCircle2, 
  X,
  FileCheck
} from 'lucide-react';
import api from '../api/client';
import { PageTransition } from '../components/ui/EnterpriseUI';
import './EmployeeDocuments.css';

interface DocItem {
  id: string;
  name: string;
  category: string;
  type: string;
  sensitivity: string;
  size: string;
  size_mb: number;
  description: string;
  updated: string;
}

export default function EmployeeDocumentsPage() {
  const [documents, setDocuments] = useState<DocItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('All');
  const [loading, setLoading] = useState(true);
  const [activePreviewDoc, setActivePreviewDoc] = useState<DocItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const fetchDocs = async () => {
      try {
        const res = await api.get('/employee/documents');
        setDocuments(res.data);
      } catch (err) {
        console.error('Failed to load employee documents:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDocs();
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleView = async (doc: DocItem) => {
    setActivePreviewDoc(doc);
    try {
      await api.post('/employee/telemetry/event', {
        event_type: 'DOCUMENT_VIEW',
        resource: doc.name,
        resource_type: 'file',
        action: 'view',
        sensitivity: doc.sensitivity,
        metadata: {
          category: doc.category,
          size_mb: doc.size_mb,
          file_type: doc.type,
        },
      });
      showToast(`Viewing: ${doc.name}`);
    } catch (err) {
      console.warn('Telemetry event error:', err);
    }
  };

  const handleDownload = async (doc: DocItem) => {
    try {
      await api.post('/employee/telemetry/event', {
        event_type: 'DOCUMENT_DOWNLOAD',
        resource: doc.name,
        resource_type: 'file',
        action: 'download',
        sensitivity: doc.sensitivity,
        metadata: {
          category: doc.category,
          size_mb: doc.size_mb,
          file_type: doc.type,
        },
      });
      showToast(`Downloaded: ${doc.name} (${doc.size})`);
    } catch (err) {
      console.warn('Telemetry event error:', err);
    }
  };

  const getFileIcon = (type: string) => {
    switch (type.toUpperCase()) {
      case 'PDF':
        return <FileText size={18} className="doc-icon pdf" />;
      case 'XLSX':
      case 'CSV':
        return <FileSpreadsheet size={18} className="doc-icon xlsx" />;
      default:
        return <FileCode size={18} className="doc-icon default" />;
    }
  };

  const tabs = ['All', 'Human Resources', 'Security & Compliance', 'Finance', 'R&D / Defense', 'Marketing'];

  const filteredDocs = documents.filter((doc) => {
    const matchesSearch =
      doc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesTab = activeTab === 'All' || doc.category.toLowerCase().includes(activeTab.toLowerCase());
    return matchesSearch && matchesTab;
  });

  return (
    <PageTransition className="emp-docs-root">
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
          <h1 className="emp-page-title">Corporate Documents</h1>
          <p className="emp-page-subtitle">
            Internal corporate file repository, project specifications, and policy briefs.
          </p>
        </div>
        <div className="emp-audit-notice">
          <FileCheck size={14} />
          <span>Document transfers audited</span>
        </div>
      </div>

      {/* Search & Tabs Toolbar */}
      <div className="emp-docs-toolbar">
        <div className="emp-search-wrap">
          <Search size={16} className="emp-search-icon" />
          <input
            type="text"
            className="emp-search-input"
            placeholder="Search documents by name, department, or keyword..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="emp-tabs-wrap">
          {tabs.map((tab) => (
            <button
              key={tab}
              type="button"
              className={`emp-tab-btn ${activeTab === tab ? 'active' : ''}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Documents Table */}
      <div className="emp-table-card">
        {loading ? (
          <div className="emp-table-loading">Loading repository documents...</div>
        ) : filteredDocs.length === 0 ? (
          <div className="emp-table-empty">
            <FileText size={32} />
            <p>No documents matched your query.</p>
          </div>
        ) : (
          <table className="emp-table">
            <thead>
              <tr>
                <th>Document Name</th>
                <th>Category</th>
                <th>Type</th>
                <th>Size</th>
                <th>Updated</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredDocs.map((doc) => (
                <tr key={doc.id}>
                  <td>
                    <div className="emp-doc-name-cell">
                      {getFileIcon(doc.type)}
                      <div className="emp-doc-titles">
                        <span className="emp-doc-filename">{doc.name}</span>
                        <span className="emp-doc-desc">{doc.description}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="emp-category-pill">{doc.category}</span>
                  </td>
                  <td>
                    <span className="emp-type-pill">{doc.type}</span>
                  </td>
                  <td className="emp-meta-cell">{doc.size}</td>
                  <td className="emp-meta-cell">{doc.updated}</td>
                  <td>
                    <div className="emp-actions-cell">
                      <button
                        type="button"
                        className="emp-btn-secondary"
                        onClick={() => handleView(doc)}
                        title="View document"
                      >
                        <Eye size={14} />
                        <span>View</span>
                      </button>
                      <button
                        type="button"
                        className="emp-btn-primary"
                        onClick={() => handleDownload(doc)}
                        title="Download document"
                      >
                        <Download size={14} />
                        <span>Download</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Document Preview Modal */}
      {activePreviewDoc && (
        <div className="emp-modal-backdrop" onClick={() => setActivePreviewDoc(null)}>
          <div className="emp-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="emp-modal-header">
              <div className="emp-modal-title-wrap">
                {getFileIcon(activePreviewDoc.type)}
                <div>
                  <h3 className="emp-modal-title">{activePreviewDoc.name}</h3>
                  <span className="emp-modal-category">{activePreviewDoc.category}</span>
                </div>
              </div>
              <button
                type="button"
                className="emp-modal-close"
                onClick={() => setActivePreviewDoc(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="emp-modal-body">
              <div className="emp-modal-doc-info">
                <div className="emp-info-grid">
                  <div className="emp-info-box">
                    <span className="emp-info-lbl">Format</span>
                    <span className="emp-info-txt">{activePreviewDoc.type} Document</span>
                  </div>
                  <div className="emp-info-box">
                    <span className="emp-info-lbl">File Size</span>
                    <span className="emp-info-txt">{activePreviewDoc.size}</span>
                  </div>
                  <div className="emp-info-box">
                    <span className="emp-info-lbl">Last Modified</span>
                    <span className="emp-info-txt">{activePreviewDoc.updated}</span>
                  </div>
                </div>

                <div className="emp-doc-preview-content">
                  <div className="emp-doc-page-simulation">
                    <h4>Document Overview: {activePreviewDoc.name}</h4>
                    <p>{activePreviewDoc.description}</p>
                    <hr />
                    <p className="emp-doc-page-text">
                      This is an authorized corporate intranet document stored within the Sentinel Enterprise asset repository. Access to this artifact is logged in according to company compliance guidelines.
                    </p>
                    {activePreviewDoc.sensitivity === 'critical' && (
                      <div className="emp-doc-restricted-tag">
                        <ShieldAlert size={14} />
                        <span>Restricted Classification: Authorized Personnel Only</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="emp-modal-footer">
              <button
                type="button"
                className="emp-btn-secondary"
                onClick={() => setActivePreviewDoc(null)}
              >
                Close Preview
              </button>
              <button
                type="button"
                className="emp-btn-primary"
                onClick={() => {
                  handleDownload(activePreviewDoc);
                  setActivePreviewDoc(null);
                }}
              >
                <Download size={15} />
                <span>Download Document</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </PageTransition>
  );
}
