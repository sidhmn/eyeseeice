import { useText } from '../i18n/language';
import { server } from '../lib/server';
import { NoticeEdge } from './Curves';

export function DemoNotice() {
  const { demo } = useText();
  return (
    <div className="demo-notice">
      <p>
        <strong>{demo.label}</strong> {demo.fictional} {server ? demo.connected : demo.offline}
      </p>
      <NoticeEdge />
    </div>
  );
}
