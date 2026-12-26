import { useCallback, useMemo, useRef, useState } from 'react';
import { listReports, reviewReport, type ReviewReport } from '../lib/moderation';
import { useText } from '../i18n/language';
import { type ReportStatus, timeAgo, timeLeft } from '../lib/reports';
import { useLoad } from '../lib/useLoad';
import { MapPanel } from './MapPanel';

const STATUSES: ReportStatus[] = ['pending', 'approved', 'rejected'];

export function ReviewQueue() {
  const [status, setStatus] = useState<ReportStatus>('pending');
  const { moderate: text } = useText();

  return (
    <>
      <div className="filters" role="group" aria-label={text.show}>
        {STATUSES.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={value === status}
            onClick={() => setStatus(value)}
          >
            {text.tabs[value].label}
          </button>
        ))}
      </div>
      {/* The key starts each list afresh, so one tab never shows another's reports. */}
      <Queue key={status} status={status} />
    </>
  );
}

function Queue({ status }: { status: ReportStatus }) {
  const messages = useText();
  const text = messages.moderate;
  const secondAction = status === 'approved' ? text.takeDown : text.reject;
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
      setMessage(text.done[saved ? decision : 'conflict'](report.location));
      // The button that was pressed is gone, so give keyboard users a place to continue from.
      headingRef.current?.focus();
    } catch {
      setError(text.saveFailed);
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
          {text.tabs[status].label}
        </h2>
        <button
          type="button"
          className="button secondary"
          onClick={() => {
            setMessage('');
            refresh();
          }}
          disabled={loading}
        >
          {loading ? messages.loading : messages.refresh}
        </button>
      </div>
      <p role="status">{message}</p>
      <div role="alert">
        {failed && <p className="error">{text.loadFailed}</p>}
        {error && <p className="error">{error}</p>}
      </div>
      {reports?.length === 0 && <p>{text.tabs[status].empty}</p>}
      <ul className="reports">
        {reports?.map((report) => (
          <li key={report.id} className="review">
            {report.photoUrl && !photoMissing(report) && (
              <img
                src={report.photoUrl}
                alt={messages.photoOf(report.location)}
                onError={() => setFailedPhotos((failed) => [...failed, report.photoUrl!])}
              />
            )}
            {photoMissing(report) && (
              <p className="error">{text.photoMissing}</p>
            )}
            <div>
              <h3>{report.location}</h3>
              <p>{report.description}</p>
              <p className="meta">
                {timeAgo(report.createdAt, loadedAt, messages.time)},{' '}
                {timeLeft(report.expiresAt, loadedAt, messages.time)}
              </p>
              {report.pin && <ReviewMap report={report} />}
              <div className="actions">
                {status !== 'approved' && (
                  <button
                    type="button"
                    className="button"
                    disabled={busyId !== '' || photoMissing(report)}
                    aria-label={`${text.approve} ${report.location}`}
                    onClick={() => review(report, 'approved')}
                  >
                    {text.approve}
                  </button>
                )}
                {status !== 'rejected' && (
                  <button
                    type="button"
                    className="button secondary"
                    disabled={busyId !== ''}
                    aria-label={`${secondAction} ${report.location}`}
                    onClick={() => review(report, 'rejected')}
                  >
                    {secondAction}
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
  const { moderate: text } = useText();
  const pins = useMemo(
    () => (report.pin ? [{ ...report.pin, id: report.id, label: report.location }] : []),
    [report],
  );
  return <MapPanel openLabel={text.checkPin} pins={pins} />;
}
