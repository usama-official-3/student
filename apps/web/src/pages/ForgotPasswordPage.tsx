import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, Input, Label } from '../components/ui';
import { apiFetch } from '../lib/api';
import { setPageMeta } from '../lib/meta';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setPageMeta({ title: 'Forgot password — STUDENTOS', robots: 'noindex,nofollow' });
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await apiFetch('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="panel narrow auth-panel">
      <h1>Forgot password</h1>
      {done ? (
        <Alert tone="success" title="Check your email">
          If an account exists for that email, a reset link was sent. In local development, check the
          API console or memory email provider.
        </Alert>
      ) : (
        <form className="form" onSubmit={onSubmit}>
          <div className="form-field">
            <Label htmlFor="forgot-email">Email</Label>
            <Input
              id="forgot-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>
          {error ? (
            <Alert tone="danger" title="Request failed">
              {error}
            </Alert>
          ) : null}
          <Button type="submit" disabled={pending}>
            {pending ? 'Sending…' : 'Send reset link'}
          </Button>
        </form>
      )}
      <p className="muted">
        <Link to="/login">Back to login</Link>
      </p>
    </section>
  );
}
