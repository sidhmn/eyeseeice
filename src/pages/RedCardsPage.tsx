import { PageTitle } from '../components/PageTitle';

const LANGUAGES = [
  'Amharic', 'Arabic', 'Chinese', 'English', 'Farsi', 'French', 'Haitian Creole', 'Hmong',
  'Khmer', 'Korean', 'Pashto', 'Portuguese', 'Punjabi', 'Russian', 'Spanish', 'Tagalog',
  'Tigrinya', 'Ukrainian', 'Vietnamese',
];

export function RedCardsPage() {
  return (
    <>
      <PageTitle title="Red cards" />
      <p>
        The Immigrant Legal Resource Center’s red cards help people assert their rights and defend
        themselves in many situations, such as when ICE agents go to a home.
      </p>
      <a className="button" href="https://www.ilrc.org/red-cards-tarjetas-rojas">
        Get a card from ILRC
      </a>
      <h2>Languages include</h2>
      <ul className="languages">
        {LANGUAGES.map((language) => (
          <li key={language}>{language}</li>
        ))}
      </ul>
    </>
  );
}
