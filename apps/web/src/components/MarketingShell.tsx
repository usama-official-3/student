import { useEffect, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { NavLink, Outlet } from 'react-router-dom';
import { APP_NAME } from '@studentos/shared';
import {
  Download,
  HelpCircle,
  Home,
  LayoutGrid,
  LogIn,
  LogOut,
  Menu,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { MarketingLenis } from '../marketing/scroll/MarketingLenis';
import { AmbientBackdrop } from '../motion/AmbientBackdrop';
import { MarketingWebGLField } from '../motion/MarketingWebGLField';
import { PageFade } from '../motion/PageFade';
import { openInstallPrompt } from '../pwa/PwaInstallPrompt';
import { isStandaloneDisplay } from '../pwa/installState';
import { ThemeToggle } from './ThemeToggle';
import { Button } from './ui/Button';
import { VerifyEmailBanner } from './VerifyEmailBanner';

function MarketingLinks({
  onNavigate,
  showInstall,
  variant,
}: {
  onNavigate?: () => void;
  showInstall: boolean;
  variant: 'desktop' | 'drawer';
}) {
  const { user, logout } = useAuth();
  const drawer = variant === 'drawer';

  return (
    <>
      <div className="marketing-nav-links">
        <NavLink to="/" end onClick={onNavigate}>
          {drawer ? <Home size={18} aria-hidden /> : null}
          Home
        </NavLink>
        <NavLink to="/features" onClick={onNavigate}>
          {drawer ? <LayoutGrid size={18} aria-hidden /> : null}
          Features
        </NavLink>
        <NavLink to="/how-it-works" onClick={onNavigate}>
          {drawer ? <Sparkles size={18} aria-hidden /> : null}
          How it works
        </NavLink>
        <NavLink to="/help" onClick={onNavigate}>
          {drawer ? <HelpCircle size={18} aria-hidden /> : null}
          Help
        </NavLink>
      </div>
      <div className="marketing-nav-auth">
        {showInstall ? (
          <button
            type="button"
            className="marketing-nav-login marketing-nav-install"
            onClick={() => {
              onNavigate?.();
              openInstallPrompt();
            }}
          >
            <Download size={15} aria-hidden />
            Install app
          </button>
        ) : null}
        {user ? (
          <>
            <NavLink to="/app" className="marketing-nav-login" onClick={onNavigate}>
              Open app
            </NavLink>
            <button
              type="button"
              className="marketing-nav-cta"
              onClick={() => {
                onNavigate?.();
                void logout();
              }}
            >
              {drawer ? <LogOut size={16} aria-hidden /> : null}
              Logout
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login" className="marketing-nav-login" onClick={onNavigate}>
              {drawer ? <LogIn size={16} aria-hidden /> : null}
              Login
            </NavLink>
            <NavLink to="/register" className="marketing-nav-cta" onClick={onNavigate}>
              {drawer ? <UserPlus size={16} aria-hidden /> : null}
              Register
            </NavLink>
          </>
        )}
      </div>
    </>
  );
}

export function MarketingShell() {
  const [navOpen, setNavOpen] = useState(false);
  const [standalone, setStandalone] = useState(() => isStandaloneDisplay());
  const [portalReady, setPortalReady] = useState(false);
  const navId = useId();
  const showInstall = !standalone;

  useEffect(() => {
    setPortalReady(true);
  }, []);

  useEffect(() => {
    const sync = () => setStandalone(isStandaloneDisplay());
    sync();
    const mq = window.matchMedia('(display-mode: standalone)');
    mq.addEventListener?.('change', sync);
    window.addEventListener('appinstalled', sync);
    return () => {
      mq.removeEventListener?.('change', sync);
      window.removeEventListener('appinstalled', sync);
    };
  }, []);

  useEffect(() => {
    if (!navOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setNavOpen(false);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [navOpen]);

  function closeNav() {
    setNavOpen(false);
  }

  const drawer =
    portalReady &&
    createPortal(
      <>
        <button
          type="button"
          className={
            navOpen
              ? 'marketing-drawer-backdrop is-open'
              : 'marketing-drawer-backdrop'
          }
          aria-label="Close menu"
          tabIndex={navOpen ? 0 : -1}
          aria-hidden={!navOpen}
          onClick={closeNav}
        />
        <nav
          id={navId}
          className={navOpen ? 'marketing-drawer open' : 'marketing-drawer'}
          aria-label="Mobile"
          aria-hidden={!navOpen}
          data-standalone={standalone ? 'true' : undefined}
        >
          <div className="marketing-drawer-head">
            <div className="marketing-drawer-brand">
              <span className="marketing-drawer-orb" aria-hidden />
              <div>
                <p className="marketing-drawer-title">{APP_NAME}</p>
                <p className="marketing-drawer-sub">
                  {standalone ? 'Installed app' : 'Student academic OS'}
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Close menu"
              onClick={closeNav}
            >
              <X size={18} aria-hidden />
            </Button>
          </div>
          <MarketingLinks
            onNavigate={closeNav}
            showInstall={showInstall}
            variant="drawer"
          />
        </nav>
      </>,
      document.body,
    );

  return (
    <MarketingLenis>
      <div
        className={
          standalone ? 'marketing-shell is-standalone' : 'marketing-shell'
        }
        data-marketing-surface="futura"
      >
        <AmbientBackdrop />
        <MarketingWebGLField />
        <header className="marketing-topbar">
          <div className="marketing-container marketing-topbar-inner">
            <NavLink to="/" className="brand-mark" onClick={closeNav}>
              <span className="brand-mark-orb" aria-hidden="true" />
              <span className="brand-mark-text">{APP_NAME}</span>
            </NavLink>
            <div className="marketing-topbar-actions">
              <nav className="marketing-nav marketing-nav-desktop" aria-label="Primary">
                <MarketingLinks showInstall={showInstall} variant="desktop" />
              </nav>
              <ThemeToggle />
              <Button
                className="marketing-nav-toggle"
                variant="ghost"
                size="icon"
                aria-label={navOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={navOpen}
                aria-controls={navId}
                onClick={() => setNavOpen((open) => !open)}
              >
                {navOpen ? <X size={18} aria-hidden /> : <Menu size={18} aria-hidden />}
              </Button>
            </div>
          </div>
        </header>

        {drawer}

        <VerifyEmailBanner />
        <main className="marketing-main">
          <PageFade>
            <Outlet />
          </PageFade>
        </main>
        <footer className="marketing-footer">
          <div className="marketing-container marketing-footer-inner">
            <p style={{ margin: 0 }}>Free for students. Built for academic clarity.</p>
            <p style={{ margin: 0 }}>
              <NavLink to="/privacy">Privacy</NavLink>
              {' · '}
              <NavLink to="/terms">Terms</NavLink>
              {' · '}
              <NavLink to="/help">Help</NavLink>
            </p>
          </div>
        </footer>
      </div>
    </MarketingLenis>
  );
}
