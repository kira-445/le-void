import crypto from 'crypto';

/**
 * Normalizes ADMIN_URL from environment:
 * accepts values like "my-secret", "/my-secret", "/my-secret/", or full URLs like "https://site.com/my-secret".
 */
export const normalizeAdminPath = (rawValue) => {
  const trimmed = String(rawValue || '').trim();
  if (!trimmed) return '';

  let pathname = trimmed;
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      pathname = new URL(trimmed).pathname;
    } catch {
      return '';
    }
  }

  pathname = pathname.split('?')[0].split('#')[0];
  pathname = `/${pathname.replace(/^\/+|\/+$/g, '')}`;
  return pathname === '/' ? '' : pathname;
};

export const getAdminConfig = () => {
  const path = normalizeAdminPath(process.env.ADMIN_URL);
  const username = String(process.env.ADMIN_USERNAME || '').trim();
  const password = String(process.env.ADMIN_PASSWORD || '');
  const configured = Boolean(path && username && password);
  return { configured, path, username, password };
};

export const sha256Hex = (value) =>
  crypto.createHash('sha256').update(String(value), 'utf8').digest('hex');

export const safeEqual = (a, b) => {
  const digestA = Buffer.from(sha256Hex(a), 'hex');
  const digestB = Buffer.from(sha256Hex(b), 'hex');
  return crypto.timingSafeEqual(digestA, digestB);
};

export const verifyAdminPath = (candidatePath) => {
  const cfg = getAdminConfig();
  if (!cfg.configured) return false;
  const normalizedCandidate = normalizeAdminPath(candidatePath);
  if (!normalizedCandidate) return false;
  return safeEqual(normalizedCandidate, cfg.path);
};

export const verifyAdminCredentials = ({ path, username, password }) => {
  const cfg = getAdminConfig();
  if (!cfg.configured) return { ok: false, reason: 'not_configured' };

  const pathOk = verifyAdminPath(path);
  const userOk = safeEqual(String(username || '').trim(), cfg.username);
  const passOk = safeEqual(String(password || ''), cfg.password);

  if (!pathOk || !userOk || !passOk) {
    return { ok: false, reason: 'invalid' };
  }

  return { ok: true, config: cfg };
};
