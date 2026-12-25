import { Link } from 'react-router';
import { PageTitle } from '../components/PageTitle';

export function NotFoundPage() {
  return (
    <>
      <PageTitle title="Page not found" />
      <p>
        That page doesn’t exist. <Link to="/activity">See recent activity</Link>
      </p>
    </>
  );
}
