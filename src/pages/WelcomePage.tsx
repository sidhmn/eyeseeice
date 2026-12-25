import { Link } from 'react-router';
import eye from '../assets/eye-black.png';
import { DemoNotice } from '../components/DemoNotice';
import { PageTitle } from '../components/PageTitle';

export function WelcomePage() {
  return (
    <div className="welcome">
      <DemoNotice />
      <main>
        <img src={eye} alt="" width="637" height="392" />
        <PageTitle title="Welcome">EyeSeeICE</PageTitle>
        <p>
          See how a community could share immigration enforcement sightings, with every report
          checked before it goes public.
        </p>
        <Link className="button" to="/report">
          Try the demo
        </Link>
        <Link to="/red-cards">Know your rights</Link>
      </main>
    </div>
  );
}
