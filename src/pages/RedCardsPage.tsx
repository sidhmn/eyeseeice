import { PageTitle } from '../components/PageTitle';
import { useText } from '../i18n/language';

export function RedCardsPage() {
  const { redCards: text } = useText();
  return (
    <>
      <PageTitle title={text.title} />
      <p>{text.intro}</p>
      <a className="button" href="https://www.ilrc.org/red-cards-tarjetas-rojas">
        {text.link}
      </a>
      <h2>{text.listTitle}</h2>
      <ul className="languages">
        {text.languages.map((language) => (
          <li key={language}>{language}</li>
        ))}
      </ul>
    </>
  );
}
