import { Link } from 'react-router-dom';
import { APP_NAME } from '@studentos/shared';
import { PublicContentPage } from './PublicContentPage';

export function FeaturesMarketingPage() {
  return (
    <div className="page-hero-wrap">
      <section className="page-hero page-hero--masthead" aria-label="Features">
        <p className="page-hero-kicker">Capabilities</p>
        <h1 className="page-hero-title">Features</h1>
        <p className="page-hero-lede">
          {APP_NAME} combines deterministic academic tools with optional AI assistance — so insights
          stay grounded in your data.
        </p>
        <div className="page-hero-actions">
          <Link className="btn btn-primary" to="/register">
            Get started
          </Link>
          <Link className="btn btn-ghost" to="/how-it-works">
            See how it works
          </Link>
        </div>
      </section>

      <PublicContentPage path="/features" />
    </div>
  );
}
