import { Outlet } from 'react-router-dom';
import EmployeeHeader from '../components/EmployeeHeader';
import './EmployeeLayout.css';

export default function EmployeeLayout() {
  return (
    <div className="emp-layout-root">
      <EmployeeHeader />
      <main className="emp-layout-content">
        <div className="emp-layout-container">
          <Outlet />
        </div>
      </main>
      <footer className="emp-layout-footer">
        <div className="emp-footer-content">
          <div className="emp-footer-left">
            <span>&copy; {new Date().getFullYear()} Sentinel Enterprise Systems. Authorized Corporate Intranet.</span>
          </div>
          <div className="emp-footer-right">
            <span className="emp-footer-tag">Confidential Work Environment</span>
            <span>•</span>
            <span>Telemetry & Audit Active</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
