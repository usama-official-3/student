import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Alert } from '../components/ui';
import { apiFetch, type AuthUser } from '../lib/api';
import { setPageMeta } from '../lib/meta';

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = useMemo(() => params.get('token') ?? '', [params]);
  const { refreshMe, refreshSession, accessToken } = useAuth();
  const [status, setStatus] = useState<'idle' | 'ok' | 'error'>('idle');
  const [message, setMessage] = useState('Verifying…');

  useEffect(() => {
    setPageMeta({ title: 'Verify email — STUDENTOS', robots: 'noindex,nofollow' });
  }, []);

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Missing verification token.');
      return;
    }
    void (async () => {
      try {
        await apiFetch<{ user: AuthUser }>('/auth/verify-email', {
          method: 'POST',
          body: JSON.stringify({ token }),
        });
        if (accessToken) {
          try {
            await refreshSession();
          } catch {
            await refreshMe();
          }
        }
        setStatus('ok');
        setMessage('Email verified. You can use sensitive features now.');
      } catch (error) {
        setStatus('error');
        setMessage(error instanceof Error ? error.message : 'Verification failed');
      }
    })();
  }, [token, accessToken, refreshMe, refreshSession]);

  return (
    <section className="panel narrow auth-panel">
      <h1>Email verification</h1>
      <Alert
        tone={status === 'error' ? 'danger' : status === 'ok' ? 'success' : 'neutral'}
        title={status === 'error' ? 'Verification failed' : status === 'ok' ? 'Verified' : 'Working'}
        role="status"
      >
        {message}
      </Alert>
      <p className="muted">
        <Link to="/app">Go to app</Link> · <Link to="/login">Login</Link>
      </p>
    </section>
  );
}
