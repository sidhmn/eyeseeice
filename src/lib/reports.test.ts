import { describe, expect, it } from 'vitest';
import { en } from '../i18n/en';
import { LIMITS, timeAgo, timeLeft, validateReport } from './reports';

describe('validateReport', () => {
  it('accepts a complete report without a photo', () => {
    expect(validateReport({ location: 'Example Plaza', description: 'Two vans' })).toEqual({});
  });

  it('reports every missing field at once', () => {
    expect(Object.keys(validateReport({ location: '', description: '' }))).toEqual([
      'location',
      'description',
    ]);
  });

  it('allows text at the limit and rejects one character more', () => {
    const at = { location: 'a'.repeat(LIMITS.location), description: 'b'.repeat(LIMITS.description) };
    expect(validateReport(at)).toEqual({});
    expect(validateReport({ ...at, location: `${at.location}a` })).toHaveProperty('location');
    expect(validateReport({ ...at, description: `${at.description}b` })).toHaveProperty('description');
  });
});

describe('timeAgo', () => {
  const minute = 60_000;
  it.each([
    [0, 'Just now'],
    [59 * minute, '59 min ago'],
    [60 * minute, '1 hr ago'],
    [24 * 60 * minute, '1 day ago'],
    [48 * 60 * minute, '2 days ago'],
  ])('formats %i ms', (elapsed, expected) => {
    expect(timeAgo(1_000, 1_000 + elapsed, en.time)).toBe(expected);
  });
});

describe('timeLeft', () => {
  const minute = 60_000;
  it.each([
    [0, 'expired'],
    [1, '1 min left'],
    [59 * minute, '59 min left'],
    [60 * minute, '1 hr left'],
    [6 * 60 * minute, '6 hr left'],
  ])('formats %i ms', (remaining, expected) => {
    expect(timeLeft(1_000 + remaining, 1_000, en.time)).toBe(expected);
  });
});
