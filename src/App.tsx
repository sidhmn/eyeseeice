import { useState } from 'react';
import { Route, Routes } from 'react-router';
import { Layout } from './components/Layout';
import type { NewReport, Report } from './lib/reports';
import { ActivityPage } from './pages/ActivityPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RedCardsPage } from './pages/RedCardsPage';
import { ReportPage } from './pages/ReportPage';
import { WelcomePage } from './pages/WelcomePage';

export function App() {
  // Reports live in memory only, so refreshing the page clears them.
  const [ownReports, setOwnReports] = useState<Report[]>([]);

  function addReport(report: NewReport) {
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
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
