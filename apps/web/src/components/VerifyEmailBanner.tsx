import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { fetchLocalVerifyPath, forceVerifyMe } from '../lib/localVerify';
import { Button } from './ui/Button';
import { useToast } from './ui/Toast';

export function VerifyEmailBanner() {
  const { user, accessToken, resendVerification, refreshMe, refreshSession } = useAuth();
  const { push } = useToast();
  const [message, setMessage] = useState<string | null>(null);
  const [verifyPath, setVerifyPath] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (!user || user.emailVerified) {
    return null;
  }

  async function sendAndLoadLink() {
    setPending(true);
    setMessage(null);
    setVerifyPath(null);
    try {
      await resendVerification();
      const path = await fetchLocalVerifyPath();
      if (path) {
        setVerifyPath(path);
        setMessage('Local verify link ready — click Verify now.');
      } else {
        setMessage('Verification email sent (check console in local dev).');
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not resend');
    } finally {
      setPending(false);
    }
  }

  async function verifyInstantly() {
    if (!accessToken) return;
    setPending(true);
    setMessage(null);
    try {
      await forceVerifyMe(accessToken);
      try {
        await refreshSession();
      } catch {
        await refreshMe();
      }
      push({ title: 'Email verified', description: 'AI features are unlocked.', tone: 'success' });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not verify');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="banner" role="status">
      <p>
        Your email is unverified. You can use core academic features, but AI and account-security
        actions stay locked until you verify.
      </p>
      <div className="banner-actions">
        <Button type="button" size="sm" disabled={pending} onClick={() => void verifyInstantly()}>
          {pending ? 'Verifying…' : 'Verify instantly (local)'}
        </Button>
        <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={() => void sendAndLoadLink()}>
          Resend link
        </Button>
        {verifyPath ? (
          <Link className="btn btn-ghost btn-sm" to={verifyPath}>
            Open link
          </Link>
        ) : null}
      </div>
      {message ? <p className="muted banner-note">{message}</p> : null}
    </div>
  );
}
