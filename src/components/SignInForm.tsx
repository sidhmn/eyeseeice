import { type SubmitEvent, useState } from 'react';
import { useText } from '../i18n/language';
import { signIn, SignInError, type SignInProblem } from '../lib/moderation';

export function SignInForm({ onSignedIn }: { onSignedIn: () => void }) {
  const [problem, setProblem] = useState<SignInProblem>();
  const [signingIn, setSigningIn] = useState(false);
  const { moderate: text, signInErrors } = useText();

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (signingIn) return;
    const form = new FormData(event.currentTarget);
    setProblem(undefined);
    setSigningIn(true);
    try {
      await signIn(String(form.get('email')), String(form.get('password')));
      onSignedIn();
    } catch (error) {
      setProblem(error instanceof SignInError ? error.problem : 'failed');
      setSigningIn(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <p>{text.signInIntro}</p>
      <div className="field">
        <label htmlFor="email">{text.email}</label>
        <input id="email" name="email" type="email" autoComplete="username" required />
      </div>
      <div className="field">
        <label htmlFor="password">{text.password}</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </div>
      <button className="button" type="submit" disabled={signingIn}>
        {signingIn ? text.signingIn : text.signIn}
      </button>
      <div role="alert">{problem && <p className="error">{signInErrors[problem]}</p>}</div>
    </form>
  );
}
