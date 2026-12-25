import type { CleanPhoto } from './photo';

export type ReportStatus = 'pending' | 'approved';

export interface NewReport {
  location: string;
  description: string;
  photo?: CleanPhoto;
}

export interface Report extends NewReport {
  id: string;
  /** Milliseconds since the epoch. */
  createdAt: number;
  status: ReportStatus;
}

export const LIMITS = { location: 120, description: 500 } as const;

export type FieldErrors = Partial<Record<keyof typeof LIMITS, string>>;

/** Expects trimmed values. Returns one message per invalid field. */
export function validateReport(report: NewReport): FieldErrors {
  const errors: FieldErrors = {};

  if (!report.location) errors.location = 'Enter a location.';
  else if (report.location.length > LIMITS.location)
    errors.location = `Keep the location under ${LIMITS.location + 1} characters.`;

  if (!report.description) errors.description = 'Describe what you saw.';
  else if (report.description.length > LIMITS.description)
    errors.description = `Keep the description under ${LIMITS.description + 1} characters.`;

  return errors;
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
