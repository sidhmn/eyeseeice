import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { MapPanel } from '../components/MapPanel';
import { PageTitle } from '../components/PageTitle';
import { ReportList } from '../components/ReportList';
import { listPublished } from '../lib/feed';
import type { Report } from '../lib/reports';
import { sampleReports } from '../lib/sampleReports';
import { server } from '../lib/server';
import { useLoad } from '../lib/useLoad';

const NO_REPORTS: Report[] = [];
const loadPublished = () => (server ? listPublished() : Promise.resolve(NO_REPORTS));

export function ActivityPage({ ownReports }: { ownReports: Report[] }) {
  const [openedAt] = useState(() => Date.now());
  const { loaded, failed, loading, refresh } = useLoad(loadPublished);
  const published = loaded?.data ?? NO_REPORTS;

  const pins = useMemo(
    () => [
      ...toPins(published, ''),
      ...toPins(ownReports, 'Your report: '),
      ...toPins(sampleReports, 'Sample: '),
    ],
    [published, ownReports],
  );

  return (
    <>
      <PageTitle title="Activity" />
      <MapPanel openLabel="Open map" pins={pins} />

      {server && (
        <section aria-labelledby="recent-heading">
          <div className="section-header">
            <h2 id="recent-heading">Recent sightings</h2>
            <button type="button" className="button secondary" onClick={refresh} disabled={loading}>
              {loading ? 'Loading…' : 'Refresh'}
            </button>
          </div>
          <div role="alert">
            {failed && <p className="error">We couldn’t load recent sightings. Try refreshing.</p>}
          </div>
          {loaded && published.length === 0 && <p>No sightings in the last six hours.</p>}
          {loaded && <ReportList reports={published} now={loaded.at} />}
        </section>
      )}

      <section aria-labelledby="own-heading">
        <h2 id="own-heading">Your reports</h2>
        {ownReports.length > 0 ? (
          <ReportList reports={ownReports} now={openedAt} />
        ) : (
          <p>
            You haven’t sent a report yet. <Link to="/report">Report a sighting</Link>
          </p>
        )}
      </section>
      <section aria-labelledby="sample-heading">
        <h2 id="sample-heading">Sample sightings</h2>
        <ReportList reports={sampleReports} now={openedAt} />
      </section>
    </>
  );
}

function toPins(reports: Report[], prefix: string) {
  return reports.flatMap(({ id, location, pin }) =>
    pin ? [{ ...pin, id, label: `${prefix}${location}` }] : [],
  );
}
