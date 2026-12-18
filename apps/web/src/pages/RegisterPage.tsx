import { FormEvent, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Alert, Button, Input, Label, useToast } from '../components/ui';
import { Reveal } from '../motion/Reveal';
import { setPageMeta } from '../lib/meta';

export function RegisterPage() {
  const { register, user } = useAuth();
  const navigate = useNavigate();
  const { push } = useToast();
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setPageMeta({
      title: 'Register — STUDENTOS',
      description: 'Create a free STUDENTOS account.',
      robots: 'noindex,nofollow',
    });
  }, []);

  if (user) {
    return <Navigate to="/app" replace />;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await register({
        email,
        password,
        displayName: displayName || undefined,
      });
      push({
        title: 'Account created',
        description: 'You can start now. Verify email later to unlock AI.',
        tone: 'success',
      });
      navigate('/app', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="auth-bleed auth-bleed--live">
      <div className="auth-stage">
        <Reveal>
          <aside className="auth-copy">
            <p className="brand-mark" style={{ margin: 0 }}>
              STUDENTOS
            </p>
            <h1>Create your free student workspace</h1>
            <p>
              Soft email verification means you can add a semester and courses immediately. AI quiz and
              study coach unlock after you verify.
            </p>
          </aside>
        </Reveal>
        <Reveal>
          <section className="panel narrow auth-panel">
            <h1 style={{ margin: 0, fontSize: '1.5rem' }}>Create account</h1>
            <p className="muted" style={{ margin: '0.35rem 0 0' }}>
              Free for personal student use. No university login required.
            </p>
            <form className="form" onSubmit={onSubmit}>
              <div className="form-field">
                <Label htmlFor="reg-name">Display name</Label>
                <Input
                  id="reg-name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  autoComplete="nickname"
                  placeholder="Your name"
                />
              </div>
              <div className="form-field">
                <Label htmlFor="reg-email">Email</Label>
                <Input
                  id="reg-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="form-field">
                <Label htmlFor="reg-password">Password (min 10 characters)</Label>
                <Input
                  id="reg-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={10}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 10 characters"
                />
              </div>
              {error ? (
                <Alert tone="danger" title="Could not register">
                  {error}
                </Alert>
              ) : null}
              <Button type="submit" disabled={pending}>
                {pending ? 'Creating…' : 'Register'}
              </Button>
            </form>
            <p className="muted">
              Already have an account? <Link to="/login">Login</Link>
            </p>
          </section>
        </Reveal>
      </div>
    </div>
  );
}
