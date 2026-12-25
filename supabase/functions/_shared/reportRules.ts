// Shared by the website and the server. The database checks the same limits.

export const LIMITS = { location: 120, description: 500 } as const;

export interface ReportText {
  location: string;
  description: string;
}

export type FieldErrors = Partial<Record<keyof ReportText, string>>;

/** Expects trimmed values. Returns one message per invalid field. */
export function validateReport(report: ReportText): FieldErrors {
  const errors: FieldErrors = {};

  if (!report.location) errors.location = 'Enter a location.';
  else if (report.location.length > LIMITS.location)
    errors.location = `Keep the location under ${LIMITS.location + 1} characters.`;

  if (!report.description) errors.description = 'Describe what you saw.';
  else if (report.description.length > LIMITS.description)
    errors.description = `Keep the description under ${LIMITS.description + 1} characters.`;

  return errors;
}
