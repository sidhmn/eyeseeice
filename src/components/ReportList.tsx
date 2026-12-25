import { useText } from '../i18n/language';
import { type Report, timeAgo } from '../lib/reports';

export function ReportList({ reports, now }: { reports: Report[]; now: number }) {
  const text = useText();
  return (
    <ul className="reports">
      {reports.map((report) => (
        <li key={report.id}>
          {report.photo && <img src={report.photo.url} alt={text.photoOf(report.location)} />}
          <div>
            <h3>{report.location}</h3>
            <p>{report.description}</p>
            <p className="meta">
              {timeAgo(report.createdAt, now, text.time)}
              {report.status === 'pending' && <span className="pending">{text.activity.sent}</span>}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
