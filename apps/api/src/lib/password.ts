import argon2 from 'argon2';

/** Production defaults; lighter params in test so integration suites stay reliable. */
function hashOptions(): Parameters<typeof argon2.hash>[1] {
  if (process.env.NODE_ENV === 'test') {
    return {
      type: argon2.argon2id,
      memoryCost: 16_384,
      timeCost: 1,
      parallelism: 1,
    };
  }
  return { type: argon2.argon2id };
}

export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, hashOptions());
}

export async function verifyPassword(hash: string, password: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false;
  }
}
