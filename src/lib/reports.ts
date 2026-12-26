import type { Pin, ReportText } from '../../supabase/functions/_shared/reportRules.ts';
import type { Messages } from '../i18n/en';
import type { CleanPhoto } from './photo';

export {
  type FieldErrors,
  LIMITS,
  type Pin,
  validateReport,
} from '../../supabase/functions/_shared/reportRules.ts';

export type ReportStatus = 'pending' | 'approved' | 'rejected';

export interface NewReport extends ReportText {
  photo?: CleanPhoto;
  pin?: Pin;
}

export interface Report extends ReportText {
  id: string;
  photo?: { url: string };
  pin?: Pin;
  /** Milliseconds since the epoch. */
  createdAt: number;
  status: ReportStatus;
}

export function timeAgo(then: number, now: number, text: Messages['time']): string {
  const minutes = Math.floor((now - then) / 60_000);
  if (minutes < 1) return text.justNow;
  if (minutes < 60) return text.minutesAgo(minutes);
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? text.hoursAgo(hours) : text.daysAgo(Math.floor(hours / 24));
}

export function timeLeft(until: number, now: number, text: Messages['time']): string {
  const minutes = Math.ceil((until - now) / 60_000);
  if (minutes <= 0) return text.expired;
  return minutes < 60 ? text.minutesLeft(minutes) : text.hoursLeft(Math.floor(minutes / 60));
}
