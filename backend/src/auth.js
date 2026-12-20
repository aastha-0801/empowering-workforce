import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export const AUTH_COOKIE = 'ew_session';
const MAX_AGE_SECONDS = 60 * 60 * 8;

export function sessionConfig() {
  const secret = process.env.APP_JWT_SECRET;
  if (!secret || secret.length < 32) throw new Error('APP_JWT_SECRET must contain at least 32 characters.');
  return { secret, expiresIn: MAX_AGE_SECONDS };
}
export function signSession(user) {
  const { secret, expiresIn } = sessionConfig();
  return jwt.sign({ sub: user.id }, secret, { expiresIn, issuer: 'empowering-workforce' });
}
export function verifySession(token) {
  const { secret } = sessionConfig();
  const payload = jwt.verify(token, secret, { issuer: 'empowering-workforce' });
  if (typeof payload.sub !== 'string') throw new Error('Invalid session');
  return payload.sub;
}
export function cookieOptions() {
  return { httpOnly: true, secure: process.env.COOKIE_SECURE === 'true', sameSite: process.env.COOKIE_SAME_SITE === 'none' ? 'none' : 'lax', path: '/', maxAge: MAX_AGE_SECONDS * 1000 };
}
export function clearCookieOptions() { const { maxAge, ...options } = cookieOptions(); return options; }
export function parseCookies(header = '') {
  return Object.fromEntries(header.split(';').map(v => v.trim().split(/=(.*)/s)).filter(([k,v]) => k && v !== undefined).map(([k,v]) => [k, decodeURIComponent(v)]));
}
export async function hashPassword(password) { return bcrypt.hash(password, 12); }
export async function verifyPassword(password, hash) { return bcrypt.compare(password, hash); }
export function requireAuth(req, res, next) {
  try {
    const token = parseCookies(req.headers.cookie)[AUTH_COOKIE];
    if (!token) return res.status(401).json({ error: { code: 'unauthorized', message: 'Please sign in to continue.' } });
    req.userId = verifySession(token);
    return next();
  } catch {
    return res.status(401).json({ error: { code: 'unauthorized', message: 'Please sign in to continue.' } });
  }
}
