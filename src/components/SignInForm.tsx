import { type SubmitEvent, useState } from 'react';
import { signIn, SignInError } from '../lib/moderation';

export function SignInForm({ onSignedIn }: { onSignedIn: () => void }) {
  const [error, setError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (signingIn) return;
    const form = new FormData(event.currentTarget);
    setError('');
    setSigningIn(true);
    try {
      await signIn(String(form.get('email')), String(form.get('password')));
      onSignedIn();
    } catch (problem) {
      setError(problem instanceof SignInError ? problem.message : 'Something went wrong. Try again.');
      setSigningIn(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <p>Sign in with the account the project owner gave you.</p>
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </div>
      <button className="button" type="submit" disabled={signingIn}>
        {signingIn ? 'Signing in…' : 'Sign in'}
      </button>
      <div role="alert">{error && <p className="error">{error}</p>}</div>
    </form>
  );
}
