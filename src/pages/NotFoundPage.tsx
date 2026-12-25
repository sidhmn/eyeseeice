import { Link } from 'react-router';
import { PageTitle } from '../components/PageTitle';
import { useText } from '../i18n/language';

export function NotFoundPage() {
  const { notFound: text } = useText();
  return (
    <>
      <PageTitle title={text.title} />
      <p>
        {text.text} <Link to="/activity">{text.link}</Link>
      </p>
    </>
  );
}
