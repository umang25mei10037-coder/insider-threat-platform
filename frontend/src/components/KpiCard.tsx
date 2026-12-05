import type { LucideIcon } from 'lucide-react';
import './KpiCard.css';

interface KpiCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: string;
  color?: 'cyan' | 'indigo' | 'red' | 'amber' | 'green' | 'blue';
  subtitle?: string;
}

const colorMap = {
  blue: {
    bg: '#EFF6FF',
    border: '#DBEAFE',
    icon: '#2563EB',
    badgeBg: '#EFF6FF',
    badgeText: '#1D4ED8',
  },
  cyan: {
    bg: '#F0F9FF',
    border: '#BAE6FD',
    icon: '#0284C7',
    badgeBg: '#F0F9FF',
    badgeText: '#0369A1',
  },
  indigo: {
    bg: '#EEF2FF',
    border: '#C7D2FE',
    icon: '#4F46E5',
    badgeBg: '#EEF2FF',
    badgeText: '#3730A3',
  },
  red: {
    bg: '#FEF2F2',
    border: '#FECACA',
    icon: '#DC2626',
    badgeBg: '#FEF2F2',
    badgeText: '#B91C1C',
  },
  amber: {
    bg: '#FFFBEB',
    border: '#FDE68A',
    icon: '#D97706',
    badgeBg: '#FFFBEB',
    badgeText: '#B45309',
  },
  green: {
    bg: '#F0FDF4',
    border: '#BBF7D0',
    icon: '#16A34A',
    badgeBg: '#F0FDF4',
    badgeText: '#15803D',
  },
};

export default function KpiCard({ title, value, icon: Icon, trend, color = 'blue', subtitle }: KpiCardProps) {
  const c = colorMap[color] || colorMap.blue;

  return (
    <div className="kpi-card" style={{ borderTopColor: c.icon }}>
      <div className="kpi-card__top">
        <span className="kpi-card__label">{title}</span>
        <div
          className="kpi-card__icon"
          style={{ background: c.bg, borderColor: c.border, color: c.icon }}
        >
          <Icon size={16} />
        </div>
      </div>

      <div className="kpi-card__bottom">
        <div className="kpi-card__value-group">
          <span className="kpi-card__value text-mono">{value}</span>
          {subtitle && <span className="kpi-card__subtitle">{subtitle}</span>}
        </div>
        {trend && (
          <span
            className="kpi-card__trend"
            style={{ background: c.badgeBg, color: c.badgeText }}
          >
            {trend}
          </span>
        )}
      </div>
    </div>
  );
}
