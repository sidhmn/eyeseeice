import { type Report, timeAgo } from '../lib/reports';

export function ReportList({ reports, now }: { reports: Report[]; now: number }) {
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
              {report.status === 'pending' && <span className="pending">Sent for review</span>}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
