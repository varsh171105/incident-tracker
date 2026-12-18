import { Link, NavLink, Outlet } from 'react-router';
import { useCurrentUser } from '../context/CurrentUser.jsx';
import styles from './Layout.module.css';

/** Page frame shared by every route: header, navigation and the "your name" box. */
export default function Layout() {
  const { name, setName } = useCurrentUser();
  const navClass = ({ isActive }) =>
    isActive ? `${styles.navLink} ${styles.active}` : styles.navLink;

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header className={styles.header}>
        <div className={styles.inner}>
          <Link to="/" className={styles.brand}>
            <span className={styles.mark} aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            Incident Tracker
          </Link>

          <nav aria-label="Main" className={styles.nav}>
            <NavLink to="/" end className={navClass}>
              Dashboard
            </NavLink>
            {/* No `end`: stays highlighted on /incidents/:id and /incidents/new too. */}
            <NavLink to="/incidents" className={navClass}>
              Incidents
            </NavLink>
          </nav>

          <div className={styles.actions}>
            <label className={styles.you}>
              <span className={styles.youLabel}>You</span>
              <input
                className={styles.youInput}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your name"
                maxLength={80}
                aria-describedby="your-name-hint"
              />
              <span id="your-name-hint" className="visually-hidden">
                Shown as the author of your updates and comments
              </span>
            </label>
            <Link to="/incidents/new" className={`button ${styles.report}`}>
              Report incident
            </Link>
          </div>
        </div>
      </header>

      <main id="main" className={styles.main}>
        <Outlet />
      </main>
    </>
  );
}
