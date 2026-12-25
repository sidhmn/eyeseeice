import { server } from '../lib/server';

export function DemoNotice() {
  return (
    <p className="demo-notice">
      <strong>Portfolio demo.</strong> Every sighting here is fictional.{' '}
      {server
        ? 'Reports are sent to our server and deleted after about six hours. Don’t send real ones.'
        : 'Nothing you enter leaves this browser.'}
    </p>
  );
}
