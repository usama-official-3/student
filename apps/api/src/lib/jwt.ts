import { SignJWT, jwtVerify } from 'jose';
import { env } from '../config.js';

export type AccessClaims = {
  sub: string;
  email: string;
  emailVerified: boolean;
};

const secretKey = () => new TextEncoder().encode(env.JWT_ACCESS_SECRET);

function parseTtlToSeconds(ttl: string): number {
  const match = /^(\d+)([smhd])$/.exec(ttl);
  if (!match) {
    return 15 * 60;
  }
  const n = Number(match[1]);
  const unit = match[2];
  switch (unit) {
    case 's':
      return n;
    case 'm':
      return n * 60;
    case 'h':
      return n * 3600;
    case 'd':
      return n * 86400;
    default:
      return 15 * 60;
  }
}

export async function signAccessToken(claims: AccessClaims): Promise<string> {
  const seconds = parseTtlToSeconds(env.JWT_ACCESS_TTL);
  return new SignJWT({
    email: claims.email,
    emailVerified: claims.emailVerified,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime(`${seconds}s`)
    .sign(secretKey());
}

export async function verifyAccessToken(token: string): Promise<AccessClaims> {
  const { payload } = await jwtVerify(token, secretKey());
  if (!payload.sub || typeof payload.email !== 'string') {
    throw new Error('Invalid access token');
  }
  return {
    sub: payload.sub,
    email: payload.email,
    emailVerified: Boolean(payload.emailVerified),
  };
}
