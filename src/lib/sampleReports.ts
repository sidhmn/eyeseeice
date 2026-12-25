import type { Report } from './reports';

const minutesAgo = (minutes: number) => Date.now() - minutes * 60_000;

/**
 * Fictional places and events. Do not replace these with real sightings. The pins are in open water
 * off Boston, so that nobody mistakes them for real places.
 */
export const sampleReports: Report[] = [
  {
    id: 'sample-1',
    location: 'Example Plaza, north entrance',
    description: 'Two marked vehicles parked by the north entrance. No activity seen so far.',
    createdAt: minutesAgo(12),
    status: 'approved',
    pin: { latitude: 42.34, longitude: -70.8 },
  },
  {
    id: 'sample-2',
    location: 'Sample Street Station',
    description: 'Four officers talking to people near the ticket machines.',
    createdAt: minutesAgo(47),
    status: 'approved',
    pin: { latitude: 42.31, longitude: -70.78 },
  },
  {
    id: 'sample-3',
    location: 'Placeholder Park',
    description: 'One unmarked van by the playground. It left after about ten minutes.',
    createdAt: minutesAgo(135),
    status: 'approved',
    pin: { latitude: 42.35, longitude: -70.76 },
  },
];
