import { useState } from 'react';
import { Link } from 'react-router';
import { PageTitle } from '../components/PageTitle';
import { type Report, timeAgo } from '../lib/reports';
import { sampleReports } from '../lib/sampleReports';

function ReportList({ reports, now }: { reports: Report[]; now: number }) {
  return (
    <ul className="reports">
      {reports.map((report) => (
        <li key={report.id}>
          {report.photo && <img src={report.photo.url} alt={`Submitted for ${report.location}`} />}
          <div>
            <h3>{report.location}</h3>
            <p>{report.description}</p>
            <p className="meta">
              {timeAgo(report.createdAt, now)}
              {report.status === 'pending' && <span className="pending">Pending review</span>}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ActivityPage({ ownReports }: { ownReports: Report[] }) {
  const [now] = useState(() => Date.now());

  return (
    <>
      <PageTitle title="Activity" />
      <section aria-labelledby="own-heading">
        <h2 id="own-heading">Your reports</h2>
        {ownReports.length > 0 ? (
          <ReportList reports={ownReports} now={now} />
        ) : (
          <p>
            You haven’t sent a report yet. <Link to="/report">Report a sighting</Link>
          </p>
        )}
      </section>
      <section aria-labelledby="sample-heading">
        <h2 id="sample-heading">Sample sightings</h2>
        <ReportList reports={sampleReports} now={now} />
      </section>
    </>
  );
}
