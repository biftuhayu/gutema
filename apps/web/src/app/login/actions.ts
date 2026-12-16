'use server';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { API_URL, TOKEN_COOKIE } from '@/lib/api';

type LoginState = {
  error?: string;
  lockedUntil?: string;
  permanentlyLocked?: boolean;
  failedAttempts?: number;
  failedLoginLimit?: number;
  captchaRequired?: boolean;
  challengeToken?: string;
  mfaRequired?: boolean;
  mfaSetupRequired?: boolean;
  setupSecret?: string;
  otpauthUrl?: string;
  mfaEnrolled?: boolean;
  recoveryCodes?: string[];
  captchaRefresh?: number;
};

async function setLoginCookie(accessToken: string) {
  const requestHeaders = await headers();
  const forwardedProto = requestHeaders.get('x-forwarded-proto')?.split(',')[0].trim();
  const origin = requestHeaders.get('origin');
  const host = (requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host') ?? '')
    .split(',')[0]
    .trim();
  const isLocalhost = /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host);
  const secureCookie = forwardedProto
    ? forwardedProto === 'https'
    : origin
      ? origin.startsWith('https://')
      : process.env.NODE_ENV === 'production' && !isLocalhost;
  (await cookies()).set(TOKEN_COOKIE, accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: secureCookie,
    path: '/',
    maxAge: 60 * 60 * 8,
  });
}

function messageFrom(body: any, fallback: string) {
  if (typeof body?.message === 'string') return body.message;
  if (Array.isArray(body?.message) && body.message.every((item: unknown) => typeof item === 'string')) {
    return body.message.join(' ');
  }
  return fallback;
}

export async function login(state: LoginState | undefined, f: FormData) {
  const captchaRefresh = (state?.captchaRefresh ?? 0) + 1;
  const challengeToken = f.get('challengeToken');
  if (typeof challengeToken === 'string' && challengeToken) {
    const challengeType = f.get('challengeType') === 'setup' ? 'setup' : 'login';
    const res = await fetch(
      `${API_URL}/auth/login/mfa${challengeType === 'setup' ? '-setup/confirm' : ''}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          challengeToken,
          code: f.get('code'),
        }),
      },
    ).catch(() => null);
    if (!res) {
      return { ...state, error: 'Cannot reach the server. Try again in a moment.' };
    }
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      return {
        ...state,
        challengeToken,
        mfaRequired: challengeType === 'login',
        mfaSetupRequired: challengeType === 'setup',
        error: messageFrom(body, 'The verification code was not accepted. Try again.'),
      };
    }
    if (typeof body?.accessToken !== 'string') {
      return { ...state, error: 'The server did not complete sign-in. Please try again.' };
    }
    await setLoginCookie(body.accessToken);
    if (challengeType === 'setup') {
      return {
        mfaEnrolled: true,
        recoveryCodes: Array.isArray(body.recoveryCodes) ? body.recoveryCodes : [],
      };
    }
    redirect(body.passwordChangeRequired ? '/?passwordChange=required' : '/dashboard');
  }

  const res = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: f.get('email'),
      password: f.get('password'),
      captchaToken: f.get('captchaToken'),
      captchaCode: f.get('captchaCode'),
    }),
  }).catch(() => null);

  if (!res) {
    return {
      error: 'Cannot reach the server. Try again in a moment.',
      captchaRequired: state?.captchaRequired,
      captchaRefresh,
    };
  }
  if (!res.ok) {
    if (res.status === 423) {
      const body = await res.json().catch(() => null);
      const lockedUntil =
        typeof body?.lockedUntil === 'string' &&
        Number.isFinite(Date.parse(body.lockedUntil))
          ? body.lockedUntil
          : undefined;
      return {
        error: typeof body?.message === 'string'
          ? body.message
          : body?.permanentlyLocked === true
            ? 'This account is permanently locked. Contact an administrator to unlock it.'
            : 'This account is temporarily locked.',
        captchaRequired: false,
        captchaRefresh,
        lockedUntil,
        permanentlyLocked: body?.permanentlyLocked === true,
        failedAttempts: Number.isInteger(body?.failedAttempts)
          ? body.failedAttempts
          : undefined,
        failedLoginLimit: Number.isInteger(body?.failedLoginLimit)
          ? body.failedLoginLimit
          : undefined,
      };
    }
    if (res.status === 429) {
      const body = await res.json().catch(() => null);
      return {
        error: typeof body?.message === 'string'
          ? body.message
          : 'The maximum number of active browser sessions has been reached.',
        captchaRequired: state?.captchaRequired,
        captchaRefresh,
      };
    }
    if (res.status === 428) {
      const body = await res.json().catch(() => null);
      return {
        error: messageFrom(body, 'Complete the verification code to continue.'),
        captchaRequired: body?.captchaRequired === true,
        captchaRefresh,
        failedAttempts: Number.isInteger(body?.failedAttempts)
          ? body.failedAttempts
          : undefined,
        failedLoginLimit: Number.isInteger(body?.failedLoginLimit)
          ? body.failedLoginLimit
          : undefined,
      };
    }
    if (res.status === 401) {
      const body = await res.json().catch(() => null);
      return {
        error: typeof body?.message === 'string'
          ? body.message
          : 'Email or password is incorrect.',
        captchaRequired: body?.captchaRequired === true,
        captchaRefresh,
        failedAttempts: Number.isInteger(body?.failedAttempts)
          ? body.failedAttempts
          : undefined,
        failedLoginLimit: Number.isInteger(body?.failedLoginLimit)
          ? body.failedLoginLimit
          : undefined,
      };
    }
    const body = await res.json().catch(() => null);
    return {
      error: messageFrom(body, 'Email or password is incorrect.'),
      captchaRequired: state?.captchaRequired,
      captchaRefresh,
    };
  }

  const body = await res.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return {
      error: 'The server returned an invalid sign-in response. Please try again.',
      captchaRefresh,
    };
  }
  if (body?.mfaRequired === true || body?.mfaSetupRequired === true) {
    return {
      challengeToken: body.challengeToken,
      mfaRequired: body.mfaRequired === true,
      mfaSetupRequired: body.mfaSetupRequired === true,
      setupSecret: body.secret,
      otpauthUrl: body.otpauthUrl,
    };
  }
  if (typeof body?.accessToken !== 'string') {
    return {
      error: 'The server did not complete sign-in. Please try again.',
      captchaRefresh,
    };
  }
  await setLoginCookie(body.accessToken);
  redirect(body.passwordChangeRequired ? '/?passwordChange=required' : '/dashboard');
}
