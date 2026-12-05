// Canonical employee directory metadata matching backend/app/database/init_db.py
export const EMPLOYEE_NAMES: Record<string, string> = {
  U101: 'Alice Vance',
  U102: 'John Doe',
  U103: 'Sarah Jenkins',
  U104: 'Marcus Brody',
  U105: 'David Kim',
  U106: 'Emily Chen',
  U107: 'Robert Taylor',
  U108: 'Laura Martinez',
  U109: 'James Wilson',
  U110: 'Nina Patel',
  admin: 'SOC Administrator',
  soc_analyst: 'SOC Analyst',
};

export interface DirectoryUser {
  id: number;
  username: string;
  email: string;
  is_active: boolean;
  is_admin: boolean;
  department?: string;
  role?: string;
}

export function getDisplayName(username?: string | null): string {
  if (!username) return 'Unknown User';
  const exact = EMPLOYEE_NAMES[username] || EMPLOYEE_NAMES[username.toUpperCase()];
  return exact || username;
}

export function getInitials(username?: string | null): string {
  const name = getDisplayName(username);
  if (name === username) {
    return name.slice(0, 2).toUpperCase();
  }
  const parts = name.split(' ').filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function resolveUsernameFromId(
  userId: number | null | undefined,
  users: DirectoryUser[],
  fallbackText?: string | null
): string {
  if (userId != null) {
    const match = users.find((u) => u.id === userId);
    if (match) return match.username;
  }
  if (fallbackText) {
    const codeMatch = fallbackText.match(/\b(U\d{3})\b/i);
    if (codeMatch) return codeMatch[1].toUpperCase();
  }
  if (userId === 3) return 'U101';
  if (userId === 4) return 'U102';
  if (userId === 5) return 'U103';
  if (userId === 6) return 'U104';
  if (userId != null) return `U${100 + userId}`;
  return 'U102';
}

export type RiskSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export function getSeverityFromScore(score: number): RiskSeverity {
  if (score >= 80) return 'CRITICAL';
  if (score >= 60) return 'HIGH';
  if (score >= 40) return 'MEDIUM';
  return 'LOW';
}

export function getRiskColor(severityOrScore: string | number): string {
  const sev =
    typeof severityOrScore === 'number'
      ? getSeverityFromScore(severityOrScore)
      : severityOrScore.toUpperCase();
  switch (sev) {
    case 'CRITICAL':
      return '#DC2626';
    case 'HIGH':
      return '#EA580C';
    case 'MEDIUM':
      return '#D97706';
    default:
      return '#16A34A';
  }
}
