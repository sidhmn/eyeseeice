import { useEffect, useState } from 'react';
import { PageTitle } from '../components/PageTitle';
import { ReviewQueue } from '../components/ReviewQueue';
import { SignInForm } from '../components/SignInForm';
import { useText } from '../i18n/language';
import { type Access, getAccess, onSignedOut, signOut } from '../lib/moderation';
import { server } from '../lib/server';

export function ModeratePage() {
  const { moderate: text } = useText();
  return (
    <>
      <PageTitle title={text.title} />
      {server ? <Moderation /> : <p>{text.noServer}</p>}
    </>
  );
}

function Moderation() {
  const { moderate: text } = useText();
  const [access, setAccess] = useState<Access | 'checking' | 'error'>('checking');

  useEffect(() => {
    let current = true;
    getAccess().then(
      (result) => current && setAccess(result),
      () => current && setAccess('error'),
    );
    const stop = onSignedOut(() => setAccess('signed-out'));
    return () => {
      current = false;
      stop();
    };
  }, []);

  async function checkAgain() {
    setAccess('checking');
    try {
      setAccess(await getAccess());
    } catch {
      setAccess('error');
    }
  }

  const signOutButton = (
    <button type="button" className="button secondary" onClick={() => void signOut()}>
      {text.signOut}
    </button>
  );

  switch (access) {
    case 'checking':
      return <p role="status">{text.checking}</p>;
    case 'error':
      return (
        <>
          <p role="alert">{text.checkFailed}</p>
          <button type="button" className="button" onClick={checkAgain}>
            {text.tryAgain}
          </button>
        </>
      );
    case 'signed-out':
      return <SignInForm onSignedIn={checkAgain} />;
    case 'not-moderator':
      return (
        <>
          <p role="alert">{text.notModerator}</p>
          {signOutButton}
        </>
      );
    case 'moderator':
      return (
        <>
          <ReviewQueue />
          {signOutButton}
        </>
      );
  }
}
