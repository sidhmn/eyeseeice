import { useLayoutEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import eye from '../assets/eye-white.png';
import activityIcon from '../assets/icon-activity.png';
import redCardsIcon from '../assets/icon-red-cards.png';
import { DemoNotice } from './DemoNotice';

export function Layout() {
  const { pathname } = useLocation();

  // Keep the braces: newer browsers return a promise from scrollTo, which React would reject.
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="shell">
      <DemoNotice />
      <header className="site-header">
        <Link to="/" className="brand">
          <img src={eye} alt="" width="637" height="392" />
          EyeSeeICE
        </Link>
      </header>
      <main>
        <Outlet />
      </main>
      <nav className="tab-bar" aria-label="Main">
        <NavLink to="/red-cards">
          <img src={redCardsIcon} alt="" width="94" height="79" />
          Red cards
        </NavLink>
        <NavLink to="/report">
          <span className="plus" aria-hidden="true">
            +
          </span>
          Report
        </NavLink>
        <NavLink to="/activity">
          <img src={activityIcon} alt="" width="70" height="76" />
          Activity
        </NavLink>
      </nav>
    </div>
  );
}
