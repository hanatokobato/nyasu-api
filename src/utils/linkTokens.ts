import { createHash, createHmac, timingSafeEqual } from 'crypto';

// Emailed links carry HMACs, not JWTs, so a link can never work as a login.
// The purpose prefix keeps a token for one kind of link from fitting another.
const sign = (data: string) =>
  createHmac('sha256', process.env.JWT_SECRET as string)
    .update(data)
    .digest('base64url');

const confirmationToken = (userId: string, email: string) =>
  sign(`confirm-email:${userId}:${email}`);

const unsubscribeToken = (userId: string) => sign(`unsubscribe:${userId}`);

const sha256 = (value: string) => createHash('sha256').update(value).digest();

// Digests have equal lengths, which timingSafeEqual requires.
const safeEqual = (expected: string, given: unknown) =>
  typeof given === 'string' && timingSafeEqual(sha256(expected), sha256(given));

const appUrl = () =>
  (process.env.APP_URL || 'http://localhost:3001').replace(/\/+$/, '');

const confirmationLink = (userId: string, email: string) =>
  `${appUrl()}/auth/confirm-email?user=${userId}&token=${confirmationToken(
    userId,
    email
  )}`;

export {
  confirmationToken,
  unsubscribeToken,
  safeEqual,
  appUrl,
  confirmationLink,
};
