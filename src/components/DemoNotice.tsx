import { useText } from '../i18n/language';
import { server } from '../lib/server';

export function DemoNotice() {
  const { demo } = useText();
  return (
    <p className="demo-notice">
      <strong>{demo.label}</strong> {demo.fictional} {server ? demo.connected : demo.offline}
    </p>
  );
}
