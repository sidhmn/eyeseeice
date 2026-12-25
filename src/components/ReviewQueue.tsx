import { useCallback, useMemo, useRef, useState } from 'react';
import { listReports, reviewReport, type ReviewReport } from '../lib/moderation';
import { type ReportStatus, timeAgo, timeLeft } from '../lib/reports';
import { useLoad } from '../lib/useLoad';
import { MapPanel } from './MapPanel';

const TABS: { status: ReportStatus; label: string; empty: string }[] = [
  { status: 'pending', label: 'Pending', empty: 'Nothing to review.' },
  { status: 'approved', label: 'Published', empty: 'Nothing is published right now.' },
  { status: 'rejected', label: 'Rejected', empty: 'No rejected reports.' },
];

export function ReviewQueue() {
  const [status, setStatus] = useState<ReportStatus>('pending');
  const tab = TABS.find((candidate) => candidate.status === status)!;

  return (
    <>
      <div className="filters" role="group" aria-label="Show reports">
        {TABS.map(({ status: value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={value === status}
            onClick={() => setStatus(value)}
          >
            {label}
          </button>
        ))}
      </div>
      {/* The key starts each list afresh, so one tab never shows another's reports. */}
      <ReportList key={status} {...tab} />
    </>
  );
}

function ReportList({ status, label, empty }: (typeof TABS)[number]) {
  const load = useCallback(() => listReports(status), [status]);
  const { loaded, failed, loading, refresh, update } = useLoad(load);
  const reports = loaded?.data;
  const loadedAt = loaded?.at ?? 0;
  const [busyId, setBusyId] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [failedPhotos, setFailedPhotos] = useState<string[]>([]);
  const headingRef = useRef<HTMLHeadingElement>(null);

  async function review(report: ReviewReport, decision: 'approved' | 'rejected') {
    setBusyId(report.id);
    setMessage('');
    setError('');
    try {
      const saved = await reviewReport(report, decision);
      update((current) => current.filter(({ id }) => id !== report.id));
      setMessage(
        saved
          ? `${decision === 'approved' ? 'Published' : 'Rejected'}: ${report.location}`
          : `Already changed by someone else: ${report.location}`,
      );
      // The button that was pressed is gone, so give keyboard users a place to continue from.
      headingRef.current?.focus();
    } catch {
      setError('That decision wasn’t saved. Try again.');
    } finally {
      setBusyId('');
    }
  }

  const photoMissing = ({ hasPhoto, photoUrl }: ReviewReport) =>
    hasPhoto && (!photoUrl || failedPhotos.includes(photoUrl));

  return (
    <section aria-labelledby="queue-heading">
      <div className="section-header">
        <h2 id="queue-heading" ref={headingRef} tabIndex={-1}>
          {label}
        </h2>
        <button type="button" className="button secondary" onClick={() => {
            setMessage('');
            refresh();
          }} disabled={loading}>
          {loading ? 'Loading…' : 'Refresh'}
        </button>
      </div>
      <p role="status">{message}</p>
      <div role="alert">
        {failed && <p className="error">We couldn’t load the reports. Try refreshing.</p>}
        {error && <p className="error">{error}</p>}
      </div>
      {reports?.length === 0 && <p>{empty}</p>}
      <ul className="reports">
        {reports?.map((report) => (
          <li key={report.id} className="review">
            {report.photoUrl && !photoMissing(report) && (
              <img
                src={report.photoUrl}
                alt={`Submitted for ${report.location}`}
                onError={() => setFailedPhotos((failed) => [...failed, report.photoUrl!])}
              />
            )}
            {photoMissing(report) && (
              <p className="error">
                This report’s photo didn’t load, so it can’t be approved yet. Try refreshing.
              </p>
            )}
            <div>
              <h3>{report.location}</h3>
              <p>{report.description}</p>
              <p className="meta">
                {timeAgo(report.createdAt, loadedAt)}, {timeLeft(report.expiresAt, loadedAt)}
              </p>
              {report.pin && <ReviewMap report={report} />}
              <div className="actions">
                {status !== 'approved' && (
                  <button
                    type="button"
                    className="button"
                    disabled={busyId !== '' || photoMissing(report)}
                    aria-label={`Approve ${report.location}`}
                    onClick={() => review(report, 'approved')}
                  >
                    Approve
                  </button>
                )}
                {status !== 'rejected' && (
                  <button
                    type="button"
                    className="button secondary"
                    disabled={busyId !== ''}
                    aria-label={`${status === 'approved' ? 'Take down' : 'Reject'} ${report.location}`}
                    onClick={() => review(report, 'rejected')}
                  >
                    {status === 'approved' ? 'Take down' : 'Reject'}
                  </button>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ReviewMap({ report }: { report: ReviewReport }) {
  const pins = useMemo(
    () => (report.pin ? [{ ...report.pin, id: report.id, label: report.location }] : []),
    [report],
  );
  return <MapPanel openLabel="Check the map pin" pins={pins} />;
}
