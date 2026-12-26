import { type CSSProperties, useLayoutEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigationType } from 'react-router';
import eye from '../assets/eye-white.png';
import activityIcon from '../assets/icon-activity.png';
import redCardsIcon from '../assets/icon-red-cards.png';
import { useText } from '../i18n/language';
import { DemoNotice } from './DemoNotice';
import { LanguageSelect } from './LanguageSelect';

/** In the order they appear in the tab bar. */
const TABS = ['/red-cards', '/report', '/activity'];

export function Layout() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const text = useText();
  const activeTab = TABS.indexOf(pathname.replace(/\/$/, ''));
  const mainRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    // After following a link, start keyboard and screen reader users at the new content.
    // "POP" is a page load or the back button, where the browser places focus itself.
    if (navigationType !== 'POP') mainRef.current?.focus({ preventScroll: true });
  }, [pathname, navigationType]);

  return (
    <div className="shell">
      <a className="skip-link" href="#main">
        {text.skipToContent}
      </a>
      <header>
        <DemoNotice />
        <div className="site-header">
          <Link to="/" className="brand">
            <img src={eye} alt="" width="637" height="392" />
            EyeSeeICE
          </Link>
          <LanguageSelect />
        </div>
      </header>
      <main id="main" ref={mainRef} tabIndex={-1}>
        {/* The key replays the entrance on every page change. */}
        <div className="page" key={pathname}>
          <Outlet />
        </div>
      </main>
      <nav className="tab-bar" aria-label={text.nav.label}>
        {activeTab >= 0 && (
          <span className="tab-marker" style={{ '--tab': activeTab } as CSSProperties} />
        )}
        <NavLink to="/red-cards">
          <img src={redCardsIcon} alt="" width="94" height="79" />
          {text.nav.redCards}
        </NavLink>
        <NavLink to="/report">
          <span className="plus" aria-hidden="true">
            +
          </span>
          {text.nav.report}
        </NavLink>
        <NavLink to="/activity">
          <img src={activityIcon} alt="" width="70" height="76" />
          {text.nav.activity}
        </NavLink>
      </nav>
    </div>
  );
}
