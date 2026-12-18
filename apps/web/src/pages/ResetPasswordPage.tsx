import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Alert, Button, Input, Label } from '../components/ui';
import { apiFetch } from '../lib/api';
import { setPageMeta } from '../lib/meta';

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = useMemo(() => params.get('token') ?? '', [params]);
  const [password, setPassword] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setPageMeta({ title: 'Reset password — STUDENTOS', robots: 'noindex,nofollow' });
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await apiFetch('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password }),
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reset failed');
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="panel narrow auth-panel">
      <h1>Reset password</h1>
      {!token ? (
        <Alert tone="danger" title="Missing token">
          Reset link is incomplete. Request a new one from forgot password.
        </Alert>
      ) : done ? (
        <Alert tone="success" title="Password updated">
          <Link to="/login">Sign in</Link>
        </Alert>
      ) : (
        <form className="form" onSubmit={onSubmit}>
          <div className="form-field">
            <Label htmlFor="reset-password">New password (min 10 characters)</Label>
            <Input
              id="reset-password"
              type="password"
              required
              minLength={10}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 10 characters"
            />
          </div>
          {error ? (
            <Alert tone="danger" title="Reset failed">
              {error}
            </Alert>
          ) : null}
          <Button type="submit" disabled={pending}>
            {pending ? 'Saving…' : 'Update password'}
          </Button>
        </form>
      )}
    </section>
  );
}
