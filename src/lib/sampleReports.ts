import type { Messages } from '../i18n/en';
import type { Report } from './reports';

const openedAt = Date.now();
const minutesAgo = (minutes: number) => openedAt - minutes * 60_000;

/**
 * Fictional places and events. Do not replace these with real sightings. The pins are in open water
 * off Boston, so that nobody mistakes them for real places.
 */
export const getSampleReports = ({ samples }: Messages): Report[] => [
  {
    ...samples.plaza,
    id: 'sample-1',
    createdAt: minutesAgo(12),
    status: 'approved',
    pin: { latitude: 42.34, longitude: -70.8 },
  },
  {
    ...samples.station,
    id: 'sample-2',
    createdAt: minutesAgo(47),
    status: 'approved',
    pin: { latitude: 42.31, longitude: -70.78 },
  },
  {
    ...samples.park,
    id: 'sample-3',
    createdAt: minutesAgo(135),
    status: 'approved',
    pin: { latitude: 42.35, longitude: -70.76 },
  },
];
