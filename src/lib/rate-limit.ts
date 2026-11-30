// Simple in-memory rate limiter for login attempts
const attempts = new Map<string, { count: number; resetAt: number; lockedUntil: number }>();

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes lockout

export function checkRateLimit(key: string): { allowed: boolean; remaining: number; lockedUntil?: number } {
  const now = Date.now();
  const entry = attempts.get(key);

  if (!entry) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS, lockedUntil: 0 });
    return { allowed: true, remaining: MAX_ATTEMPTS - 1 };
  }

  // Check if locked
  if (entry.lockedUntil > now) {
    return { allowed: false, remaining: 0, lockedUntil: entry.lockedUntil };
  }

  // Reset window if expired
  if (now > entry.resetAt) {
    entry.count = 1;
    entry.resetAt = now + WINDOW_MS;
    entry.lockedUntil = 0;
    return { allowed: true, remaining: MAX_ATTEMPTS - 1 };
  }

  entry.count++;

  if (entry.count > MAX_ATTEMPTS) {
    entry.lockedUntil = now + LOCKOUT_MS;
    return { allowed: false, remaining: 0, lockedUntil: entry.lockedUntil };
  }

  return { allowed: true, remaining: MAX_ATTEMPTS - entry.count };
}

export function resetRateLimit(key: string) {
  attempts.delete(key);
}

// Cleanup old entries every hour
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of attempts.entries()) {
    if (entry.resetAt < now && entry.lockedUntil < now) {
      attempts.delete(key);
    }
  }
}, 60 * 60 * 1000);