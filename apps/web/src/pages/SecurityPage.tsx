import { FormEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import {
  AppPage,
  AppPageAside,
  AppPageCard,
  AppPageHero,
  AppPageStage,
} from '../components/AppPage';
import { Alert, Button, Input, Label } from '../components/ui';
import { PushNotificationsCard } from '../components/PushNotificationsCard';
import { deleteAccount, exportAccount } from '../lib/account';
import { setPageMeta } from '../lib/meta';

export function SecurityPage() {
  const { accessToken, user, logout } = useAuth();
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setPageMeta({
      title: 'Security & account — STUDENTOS',
      description: 'Export or delete your STUDENTOS account data.',
      robots: 'noindex,nofollow',
    });
  }, []);

  async function onExport() {
    if (!accessToken) return;
    setExporting(true);
    setError(null);
    setMessage(null);
    try {
      const data = await exportAccount(accessToken);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `studentos-export-${data.exportedAt.slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setMessage('Export downloaded.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setExporting(false);
    }
  }

  async function onDelete(event: FormEvent) {
    event.preventDefault();
    if (!accessToken) return;
    setDeleting(true);
    setError(null);
    setMessage(null);
    try {
      if (confirm !== 'DELETE') {
        throw new Error('Type DELETE exactly to confirm.');
      }
      await deleteAccount(accessToken);
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setDeleting(false);
    }
  }

  const verified = Boolean(user?.emailVerified);

  return (
    <AppPage>
      <AppPageHero
        pill={
          <>
            <Shield size={14} aria-hidden />
            Account control
          </>
        }
        title="Security"
        accent="& data"
        description="Export your archive or permanently close this account."
      />

      {!verified ? (
        <Alert tone="warning" title="Email verification required">
          Verify your email before exporting or deleting your account.
        </Alert>
      ) : null}

      {message ? (
        <Alert tone="success" title="Done">
          {message}
        </Alert>
      ) : null}
      {error ? (
        <Alert tone="danger" title="Could not complete">
          {error}
        </Alert>
      ) : null}

      {accessToken ? <PushNotificationsCard accessToken={accessToken} /> : null}

      <AppPageStage>
        <AppPageCard title="Data export">
          <p className="muted" style={{ marginTop: 0 }}>
            Download a JSON archive of your profile, courses, grades, attendance, notes, quizzes,
            and plans.
          </p>
          <Button
            type="button"
            className="app-page-cta"
            onClick={() => void onExport()}
            disabled={!verified || exporting}
          >
            {exporting ? 'Preparing…' : 'Download export'}
          </Button>

          <div style={{ marginTop: '2rem' }}>
            <h2 className="app-page-card-title">Delete account</h2>
            <p className="muted">
              Soft-deletes your login, revokes sessions, and anonymizes the account email. Type{' '}
              <strong>DELETE</strong> to confirm.
            </p>
            <form className="form" onSubmit={onDelete}>
              <div className="form-field">
                <Label htmlFor="delete-confirm">Confirmation</Label>
                <Input
                  id="delete-confirm"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  autoComplete="off"
                  placeholder="DELETE"
                  disabled={!verified || deleting}
                />
              </div>
              <Button
                type="submit"
                variant="danger"
                disabled={!verified || deleting || confirm !== 'DELETE'}
              >
                {deleting ? 'Deleting…' : 'Delete account'}
              </Button>
            </form>
          </div>
        </AppPageCard>

        <AppPageAside tone="rose">
          <p className="app-page-aside-eyebrow">Privacy</p>
          <h3 className="app-page-aside-title">Your data, your call</h3>
          <p className="app-page-aside-body">
            Export anytime. Deletion is irreversible from the product UI — take a download first if
            you might need records later.
          </p>
          <div className="app-page-aside-icon" aria-hidden>
            <Shield size={30} strokeWidth={1.6} />
          </div>
        </AppPageAside>
      </AppPageStage>
    </AppPage>
  );
}
