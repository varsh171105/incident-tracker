import { Link } from 'react-router';
import styles from './Page.module.css';

export default function NotFoundPage() {
  return (
    <>
      <title>Page not found · Incident Tracker</title>
      <header className={styles.header}>
        <div>
          <p className="eyebrow">404</p>
          <h1 className={styles.title}>This page doesn’t exist.</h1>
          <p className={styles.intro}>Check the address, or go back to the dashboard.</p>
        </div>
      </header>
      <Link to="/" className="button button--primary">
        Go to dashboard
      </Link>
    </>
  );
}
