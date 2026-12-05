import type { ReactNode } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { AlertCircle, RefreshCw, X, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import './EnterpriseUI.css';

/* ── Page Transition Wrapper ─────────────────────────────────────────────── */
export function PageTransition({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

/* ── Animated Surface Card ───────────────────────────────────────────────── */
export function MotionCard({
  children,
  className = '',
  delay = 0,
  onClick,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  onClick?: () => void;
}) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return (
      <div className={`panel-card ${className}`} onClick={onClick}>
        {children}
      </div>
    );
  }

  return (
    <motion.div
      className={`panel-card ${className}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay, ease: [0.22, 1, 0.36, 1] }}
      onClick={onClick}
    >
      {children}
    </motion.div>
  );
}

/* ── Risk Severity Badge ─────────────────────────────────────────────────── */
export function RiskBadge({
  severity,
  score,
}: {
  severity: string;
  score?: number;
}) {
  const norm = (severity || 'LOW').toLowerCase();
  const badgeClass =
    norm === 'critical'
      ? 'badge-critical'
      : norm === 'high'
      ? 'badge-high'
      : norm === 'medium'
      ? 'badge-medium'
      : norm === 'info'
      ? 'badge-info'
      : 'badge-low';

  return (
    <span className={`badge ${badgeClass}`}>
      <span className="risk-badge-dot" />
      <span>{severity.toUpperCase()}</span>
      {score !== undefined && <span className="text-mono">· {score}</span>}
    </span>
  );
}

/* ── Empty State ─────────────────────────────────────────────────────────── */
export function EmptyState({
  icon: Icon = CheckCircle2,
  title,
  description,
  action,
  tone = 'neutral',
}: {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  tone?: 'neutral' | 'success' | 'warning' | 'danger';
}) {
  return (
    <div className="empty-state">
      <div className={`empty-state-icon empty-state-icon--${tone}`}>
        <Icon size={22} />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action && <div className="empty-state-action">{action}</div>}
    </div>
  );
}

/* ── Error State ─────────────────────────────────────────────────────────── */
export function ErrorState({
  title = 'Unable to load data',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="ui-error-state panel-card">
      <div className="ui-error-icon">
        <AlertCircle size={22} />
      </div>
      <h3>{title}</h3>
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
          <RefreshCw size={13} />
          <span>Retry Request</span>
        </button>
      )}
    </div>
  );
}

/* ── Loading Skeleton Grid ───────────────────────────────────────────────── */
export function LoadingSkeleton({
  rows = 4,
  cards = 0,
}: {
  rows?: number;
  cards?: number;
}) {
  return (
    <div className="ui-skeleton-wrap" aria-busy="true" aria-label="Loading content">
      {cards > 0 && (
        <div className="ui-skeleton-cards">
          {Array.from({ length: cards }).map((_, idx) => (
            <div key={idx} className="skeleton skeleton-card" />
          ))}
        </div>
      )}
      {rows > 0 && (
        <div className="panel-card ui-skeleton-table">
          {Array.from({ length: rows }).map((_, idx) => (
            <div key={idx} className="skeleton ui-skeleton-row" />
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Confirmation Dialog ─────────────────────────────────────────────────── */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'primary',
  loading = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'primary' | 'danger';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="ui-dialog-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.15 }}
          onClick={onCancel}
        >
          <motion.div
            className="ui-dialog-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ui-dialog-title"
            initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ui-dialog-header">
              <div className={`ui-dialog-icon ui-dialog-icon--${tone}`}>
                <AlertTriangle size={18} />
              </div>
              <div className="ui-dialog-title-wrap">
                <h3 id="ui-dialog-title">{title}</h3>
                <p>{description}</p>
              </div>
              <button
                type="button"
                className="ui-dialog-close"
                onClick={onCancel}
                aria-label="Close dialog"
              >
                <X size={16} />
              </button>
            </div>
            <div className="ui-dialog-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onCancel}
                disabled={loading}
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                className={`btn ${tone === 'danger' ? 'btn-danger' : 'btn-primary'}`}
                onClick={onConfirm}
                disabled={loading}
              >
                {loading ? 'Processing...' : confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
