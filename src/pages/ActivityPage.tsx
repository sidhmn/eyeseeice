import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { MapPanel } from '../components/MapPanel';
import { PageTitle } from '../components/PageTitle';
import { ReportList } from '../components/ReportList';
import { useText } from '../i18n/language';
import { listPublished } from '../lib/feed';
import type { Report } from '../lib/reports';
import { getSampleReports } from '../lib/sampleReports';
import { server } from '../lib/server';
import { useLoad } from '../lib/useLoad';

const NO_REPORTS: Report[] = [];
const loadPublished = () => (server ? listPublished() : Promise.resolve(NO_REPORTS));

export function ActivityPage({ ownReports }: { ownReports: Report[] }) {
  const [openedAt] = useState(() => Date.now());
  const { loaded, failed, loading, refresh } = useLoad(loadPublished);
  const text = useText();
  const samples = useMemo(() => getSampleReports(text), [text]);
  const published = loaded?.data ?? NO_REPORTS;

  const pins = useMemo(
    () => [
      ...toPins(published, (location) => location),
      ...toPins(ownReports, text.activity.ownPin),
      ...toPins(samples, text.activity.samplePin),
    ],
    [published, ownReports, samples, text],
  );

  return (
    <>
      <PageTitle title={text.activity.title} />
      <MapPanel startOpen openLabel={text.map.open} pins={pins} />

      {server && (
        <section aria-labelledby="recent-heading">
          <div className="section-header">
            <h2 id="recent-heading">{text.activity.recent}</h2>
            <button type="button" className="button secondary" onClick={refresh} disabled={loading}>
              {loading ? text.loading : text.refresh}
            </button>
          </div>
          <div role="alert">
            {failed && <p className="error">{text.activity.recentFailed}</p>}
          </div>
          {loaded && published.length === 0 && <p>{text.activity.recentEmpty}</p>}
          {loaded && <ReportList reports={published} now={loaded.at} />}
        </section>
      )}

      <section aria-labelledby="own-heading">
        <h2 id="own-heading">{text.activity.own}</h2>
        {ownReports.length > 0 ? (
          <ReportList reports={ownReports} now={openedAt} />
        ) : (
          <p>
            {text.activity.ownEmpty} <Link to="/report">{text.activity.ownLink}</Link>
          </p>
        )}
      </section>
      <section aria-labelledby="sample-heading">
        <h2 id="sample-heading">{text.activity.samples}</h2>
        <ReportList reports={samples} now={openedAt} />
      </section>
    </>
  );
}

function toPins(reports: Report[], label: (location: string) => string) {
  return reports.flatMap(({ id, location, pin }) =>
    pin ? [{ ...pin, id, label: label(location) }] : [],
  );
}
