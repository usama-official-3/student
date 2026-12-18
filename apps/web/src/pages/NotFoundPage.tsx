import { Link } from 'react-router-dom';
import { APP_NAME } from '@studentos/shared';

export function NotFoundPage() {
  return (
    <section className="panel not-found-page">
      <p className="app-page-pill">404</p>
      <h1>Page not found</h1>
      <p className="muted">
        That address is not part of {APP_NAME}. Check the link, or return to a known page.
      </p>
      <div className="not-found-actions">
        <Link className="btn btn-primary" to="/">
          Marketing home
        </Link>
        <Link className="btn btn-secondary" to="/app">
          Open app
        </Link>
      </div>
    </section>
  );
}
