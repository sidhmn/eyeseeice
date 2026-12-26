// Shared by the website and the server. The database checks the same limits.

export const LIMITS = { location: 120, description: 500 } as const;

export interface ReportText {
  location: string;
  description: string;
}

/** A spot on the map, in degrees. */
export interface Pin {
  latitude: number;
  longitude: number;
}

/** Rounds to about 100 meters, so a pin never marks an exact home or person. */
export function roundPin({ latitude, longitude }: Pin): Pin {
  const round = (degrees: number) => Math.round(degrees * 1000) / 1000;
  return { latitude: round(latitude), longitude: round(longitude) };
}

export type FieldProblem = 'missing' | 'too-long';
export type FieldErrors = Partial<Record<keyof ReportText, FieldProblem>>;

/** Expects trimmed values. Returns the problem with each invalid field. */
export function validateReport(report: ReportText): FieldErrors {
  const errors: FieldErrors = {};
  for (const field of ['location', 'description'] as const) {
    if (!report[field]) errors[field] = 'missing';
    else if (report[field].length > LIMITS[field]) errors[field] = 'too-long';
  }
  return errors;
}
