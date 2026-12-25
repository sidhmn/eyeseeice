import type { ReportText } from '../../supabase/functions/_shared/reportRules.ts';
import type { CleanPhoto } from './photo';

export {
  type FieldErrors,
  LIMITS,
  validateReport,
} from '../../supabase/functions/_shared/reportRules.ts';

export type ReportStatus = 'pending' | 'approved' | 'rejected';

export interface NewReport extends ReportText {
  photo?: CleanPhoto;
}

export interface Report extends NewReport {
  id: string;
  /** Milliseconds since the epoch. */
  createdAt: number;
  status: ReportStatus;
}

export function timeAgo(then: number, now: number): string {
  const minutes = Math.floor((now - then) / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? '1 day ago' : `${days} days ago`;
}

export function timeLeft(until: number, now: number): string {
  const minutes = Math.ceil((until - now) / 60_000);
  if (minutes <= 0) return 'expired';
  if (minutes < 60) return `${minutes} min left`;
  return `${Math.floor(minutes / 60)} hr left`;
}
