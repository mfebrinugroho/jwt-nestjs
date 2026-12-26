import type { CookieOptions } from 'express';

const sameSiteValue = process.env.SESSION_SAME_SITE;

const sameSite: CookieOptions['sameSite'] =
  sameSiteValue === 'lax' ||
  sameSiteValue === 'strict' ||
  sameSiteValue === 'none'
    ? sameSiteValue
    : 'lax';

const isProduction = process.env.APP_ENV === 'production';

export const refreshCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite,
  path: '/api/auth',
};

export const refreshCookieMaxAge = 7 * 24 * 60 * 60 * 1000;
