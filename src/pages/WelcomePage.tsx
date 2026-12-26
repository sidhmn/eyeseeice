import { Link } from 'react-router';
import eye from '../assets/eye-black.png';
import { WelcomeWaves } from '../components/Curves';
import { DemoNotice } from '../components/DemoNotice';
import { LanguageSelect } from '../components/LanguageSelect';
import { PageTitle } from '../components/PageTitle';
import { useText } from '../i18n/language';

export function WelcomePage() {
  const { welcome: text } = useText();
  return (
    <div className="welcome">
      <header>
        <DemoNotice />
      </header>
      <main>
        <img src={eye} alt="" width="637" height="392" />
        <PageTitle title={text.title}>EyeSeeICE</PageTitle>
        <p>{text.intro}</p>
        <LanguageSelect />
        <Link className="button" to="/report">
          {text.start}
        </Link>
        <Link to="/red-cards">{text.rights}</Link>
      </main>
      <WelcomeWaves />
    </div>
  );
}
