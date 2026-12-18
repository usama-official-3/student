import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { APP_NAME } from '@studentos/shared';
import {
  AlertTriangle,
  BookOpen,
  Calculator,
  CalendarDays,
  CalendarRange,
  ClipboardCheck,
  Download,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Lightbulb,
  ListTodo,
  LogOut,
  Menu,
  NotebookPen,
  Palette,
  PenLine,
  FileOutput,
  ScrollText,
  Search,
  Shield,
  SquarePen,
  Target,
  X,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { PageFade } from '../motion/PageFade';
import { DeviceStatusBar } from '../pwa/DeviceStatusBar';
import { readNetworkState } from '../pwa/deviceStatus';
import { isStandaloneDisplay } from '../pwa/installState';
import { openInstallPrompt } from '../pwa/PwaInstallPrompt';
import { ActiveSemesterSwitcher } from './ActiveSemesterSwitcher';
import { NotificationBell } from './NotificationBell';
import { StudyChatWidget } from './StudyChatWidget';
import { ThemeToggle } from './ThemeToggle';
import { Button } from './ui/Button';
import { VerifyEmailBanner } from './VerifyEmailBanner';

type NavItem = {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
};

type NavSection = {
  id: string;
  label: string;
  items: readonly NavItem[];
};

const MAIN_NAV: readonly NavItem[] = [
  { to: '/app', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/app/semesters', label: 'Semesters', icon: CalendarRange },
  { to: '/app/courses', label: 'Courses', icon: BookOpen },
  { to: '/app/grades', label: 'Grades', icon: GraduationCap },
  { to: '/app/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/app/notes', label: 'Notes', icon: NotebookPen },
  { to: '/app/boards', label: 'Boards', icon: PenLine },
  { to: '/app/pdf', label: 'PDF tools', icon: FileOutput },
];

/** Bottom bar on small screens — keep to essentials so labels fit. */
const MOBILE_NAV: readonly NavItem[] = [
  { to: '/app', label: 'Home', icon: LayoutDashboard, end: true },
  { to: '/app/courses', label: 'Courses', icon: BookOpen },
  { to: '/app/grades', label: 'Grades', icon: GraduationCap },
  { to: '/app/notes', label: 'Notes', icon: NotebookPen },
  { to: '/app/boards', label: 'Boards', icon: PenLine },
];

const NAV_SECTIONS: readonly NavSection[] = [
  {
    id: 'main',
    label: 'Main',
    items: MAIN_NAV,
  },
  {
    id: 'academic',
    label: 'Academic',
    items: [
      { to: '/app/gpa', label: 'GPA', icon: Calculator },
      { to: '/app/attendance', label: 'Attendance', icon: ClipboardCheck },
      { to: '/app/assignments', label: 'Assignments', icon: FileText },
      { to: '/app/exams', label: 'Exams', icon: ScrollText },
      { to: '/app/risks', label: 'Risks', icon: AlertTriangle },
    ],
  },
  {
    id: 'study',
    label: 'Study',
    items: [
      { to: '/app/quizzes', label: 'Quizzes', icon: SquarePen },
      { to: '/app/topics', label: 'Topics', icon: Target },
      { to: '/app/planner', label: 'Planner', icon: ListTodo },
      { to: '/app/recommendations', label: 'Recs', icon: Lightbulb },
    ],
  },
  {
    id: 'settings',
    label: 'Settings',
    items: [
      { to: '/app/theme', label: 'Theme', icon: Palette },
      { to: '/app/security', label: 'Security', icon: Shield },
    ],
  },
];

const ALL_NAV = NAV_SECTIONS.flatMap((section) => section.items);

function NavLinkItem({
  item,
  onNavigate,
}: {
  item: NavItem;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onNavigate}
      className={({ isActive }) => (isActive ? 'side-link active' : 'side-link')}
    >
      <Icon size={17} strokeWidth={1.85} aria-hidden />
      <span>{item.label}</span>
    </NavLink>
  );
}

function initialsFromEmail(email: string | undefined): string {
  if (!email) return 'S';
  const local = email.split('@')[0] ?? 'S';
  const parts = local.split(/[._-]/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0]![0] ?? ''}${parts[1]![0] ?? ''}`.toUpperCase();
  return local.slice(0, 2).toUpperCase();
}

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  /** Board editor needs full screen on phones — hide the app bottom nav. */
  const boardEditorOpen = /^\/app\/boards\/[^/]+\/?$/.test(location.pathname);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const titleId = useId();
  const searchRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return ALL_NAV.filter((item) => item.label.toLowerCase().includes(q)).slice(0, 8);
  }, [query]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sidebarOpen]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
        searchRef.current?.focus();
      }
      if (event.key === 'Escape') {
        setSearchOpen(false);
        setQuery('');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  function closeSidebar() {
    setSidebarOpen(false);
  }

  function goTo(to: string) {
    navigate(to);
    setQuery('');
    setSearchOpen(false);
    closeSidebar();
  }

  const [online, setOnline] = useState(() => readNetworkState() === 'online');
  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    setOnline(readNetworkState() === 'online');
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return (
    <div className={boardEditorOpen ? 'app-layout sos-board-editing' : 'app-layout'}>
      {sidebarOpen ? (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={closeSidebar}
        />
      ) : null}

      <aside className={sidebarOpen ? 'app-sidebar open' : 'app-sidebar'} aria-labelledby={titleId}>
        <NavLink to="/" className="side-brand" id={titleId} onClick={closeSidebar}>
          <span className="side-brand-mark" aria-hidden />
          {APP_NAME}
        </NavLink>

        <nav className="side-nav" aria-label="App">
          {NAV_SECTIONS.map((section) => (
            <div key={section.id} className="side-section">
              <p className="side-label">{section.label}</p>
              {section.items.map((item) => (
                <NavLinkItem key={item.to} item={item} onNavigate={closeSidebar} />
              ))}
            </div>
          ))}
        </nav>

        <div className="side-profile">
          <div className="side-profile-row">
            <div className="side-avatar" aria-hidden>
              {initialsFromEmail(user?.email)}
            </div>
            <div className="side-profile-meta">
              <p className="side-email" title={user?.email ?? undefined}>
                {user?.email}
              </p>
              <p className="side-status">
                <span
                  className={online ? 'side-status-dot' : 'side-status-dot is-offline'}
                  aria-hidden
                />
                {online ? 'Online' : 'Offline'}
              </p>
            </div>
          </div>
          {!isStandaloneDisplay() ? (
            <button
              type="button"
              className="side-logout side-install"
              onClick={() => {
                closeSidebar();
                openInstallPrompt();
              }}
            >
              <Download size={15} strokeWidth={1.9} aria-hidden />
              <span>Install app</span>
            </button>
          ) : null}
          <button type="button" className="side-logout" onClick={() => void logout()}>
            <LogOut size={15} strokeWidth={1.9} aria-hidden />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="app-main-column">
        <header className="app-topbar">
          <div className="app-topbar-left">
            <Button
              className="menu-toggle"
              variant="ghost"
              size="icon"
              aria-label={sidebarOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={sidebarOpen}
              onClick={() => setSidebarOpen((open) => !open)}
            >
              {sidebarOpen ? <X size={18} aria-hidden /> : <Menu size={18} aria-hidden />}
            </Button>
            <ActiveSemesterSwitcher />
          </div>

          <div className={searchOpen || query ? 'app-search open' : 'app-search'}>
            <Search size={16} aria-hidden className="app-search-icon" />
            <input
              ref={searchRef}
              type="search"
              className="app-search-input"
              placeholder="Search anything…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchOpen(true);
              }}
              onFocus={() => setSearchOpen(true)}
              aria-label="Search pages"
              aria-controls={searchOpen && filtered.length > 0 ? 'app-search-results' : undefined}
            />
            <kbd className="app-search-kbd">Ctrl K</kbd>
            {searchOpen && filtered.length > 0 ? (
              <ul id="app-search-results" className="app-search-results" role="listbox">
                {filtered.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <button type="button" className="app-search-result" onClick={() => goTo(item.to)}>
                        <Icon size={15} aria-hidden />
                        <span>{item.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>

          <div className="app-topbar-right">
            <NotificationBell />
            <ThemeToggle />
            <div className="top-avatar" aria-hidden title={user?.email}>
              {initialsFromEmail(user?.email)}
            </div>
          </div>
        </header>
        <VerifyEmailBanner />
        <DeviceStatusBar />
        <main className="app-content">
          <PageFade>
            <Outlet />
          </PageFade>
        </main>
      </div>

      {!boardEditorOpen ? (
        <nav className="app-mobile-nav" aria-label="Mobile app">
          {MOBILE_NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => (isActive ? 'active' : undefined)}
            >
              <span className="app-mobile-nav-icon" aria-hidden>
                <Icon size={20} strokeWidth={1.9} />
              </span>
              <span className="app-mobile-nav-label">{label}</span>
            </NavLink>
          ))}
        </nav>
      ) : null}

      {!boardEditorOpen ? <StudyChatWidget /> : null}
    </div>
  );
}
