import { useEffect, useState } from 'react';
import { PageTitle } from '../components/PageTitle';
import { ReviewQueue } from '../components/ReviewQueue';
import { SignInForm } from '../components/SignInForm';
import { type Access, getAccess, onSignedOut, signOut } from '../lib/moderation';
import { server } from '../lib/server';

export function ModeratePage() {
  return (
    <>
      <PageTitle title="Moderate reports" />
      {server ? <Moderation /> : <p>Moderation needs a server, and this demo isn’t connected to one.</p>}
    </>
  );
}

function Moderation() {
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
      Sign out
    </button>
  );

  switch (access) {
    case 'checking':
      return <p role="status">Checking your access…</p>;
    case 'error':
      return (
        <>
          <p role="alert">We couldn’t check your access.</p>
          <button type="button" className="button" onClick={checkAgain}>
            Try again
          </button>
        </>
      );
    case 'signed-out':
      return <SignInForm onSignedIn={checkAgain} />;
    case 'not-moderator':
      return (
        <>
          <p role="alert">This account isn’t a moderator. Ask the project owner to add you.</p>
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
