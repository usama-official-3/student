import { Link } from 'react-router-dom';
import { PublicContentPage } from './PublicContentPage';

export function HowItWorksMarketingPage() {
  return (
    <div className="page-hero-wrap">
      <section className="page-hero page-hero--masthead" aria-label="How it works">
        <p className="page-hero-kicker">Student path</p>
        <h1 className="page-hero-title">How it works</h1>
        <p className="page-hero-lede">
          Four steps from empty workspace to an actionable academic week.
        </p>
        <div className="page-hero-actions">
          <Link className="btn btn-primary" to="/register">
            Create your account
          </Link>
          <Link className="btn btn-ghost" to="/features">
            Browse features
          </Link>
        </div>
      </section>

      <PublicContentPage path="/how-it-works" />
    </div>
  );
}
