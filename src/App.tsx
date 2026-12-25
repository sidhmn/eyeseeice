import { lazy, Suspense, useState } from 'react';
import { Route, Routes } from 'react-router';
import { Layout } from './components/Layout';
import { useText } from './i18n/language';
import type { NewReport, Report } from './lib/reports';
import { sendReport } from './lib/submitReport';
import { ActivityPage } from './pages/ActivityPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RedCardsPage } from './pages/RedCardsPage';
import { ReportPage } from './pages/ReportPage';
import { WelcomePage } from './pages/WelcomePage';

// Loaded on demand, so visitors don't download the moderator tools.
const ModeratePage = lazy(() =>
  import('./pages/ModeratePage').then((module) => ({ default: module.ModeratePage })),
);

export function App() {
  const text = useText();
  // This visitor's own reports. Kept in memory only, so refreshing the page clears the list.
  const [ownReports, setOwnReports] = useState<Report[]>([]);

  async function addReport(report: NewReport) {
    await sendReport(report);
    setOwnReports((current) => [
      { ...report, id: crypto.randomUUID(), createdAt: Date.now(), status: 'pending' },
      ...current,
    ]);
  }

  return (
    <Routes>
      <Route index element={<WelcomePage />} />
      <Route element={<Layout />}>
        <Route path="report" element={<ReportPage onSubmit={addReport} />} />
        <Route path="activity" element={<ActivityPage ownReports={ownReports} />} />
        <Route path="red-cards" element={<RedCardsPage />} />
        <Route
          path="moderate"
          element={
            <Suspense fallback={<p role="status">{text.loading}</p>}>
              <ModeratePage />
            </Suspense>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
