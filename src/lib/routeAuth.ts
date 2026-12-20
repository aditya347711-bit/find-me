import { NextResponse, type NextRequest } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  extractBearerToken,
  parseCookies,
  verifyToken,
  type AdminTokenPayload,
  type MemberTokenPayload,
} from './auth';
import { getGroupSessionData, getSessionSecret } from './models';

export async function requireMemberSession(req: NextRequest) {
  const token = extractBearerToken(req.headers.get('authorization'));
  if (!token) {
    return {
      ok: false as const,
      response: NextResponse.json(
        {
          ok: false,
          code: 'UNAUTHORIZED',
          message: 'Your chat session has expired. Please enter your phone number and PIN again.',
        },
        { status: 401 }
      ),
    };
  }

  const secret = await getSessionSecret();
  const payload = verifyToken<MemberTokenPayload>(token, secret);
  if (!payload || payload.role !== 'member' || !payload.groupId || !payload.memberId) {
    return {
      ok: false as const,
      response: NextResponse.json(
        {
          ok: false,
          code: 'UNAUTHORIZED',
          message: 'Invalid chat session. Please log in again with your phone and PIN.',
        },
        { status: 401 }
      ),
    };
  }

  const sessionData = await getGroupSessionData(payload.groupId, payload.memberId);
  if (!sessionData) {
    return {
      ok: false as const,
      response: NextResponse.json(
        {
          ok: false,
          code: 'NO_RECORD_FOUND',
          suggestCreate: true,
          message: 'This chat was deleted or no longer exists.',
        },
        { status: 404 }
      ),
    };
  }

  return {
    ok: true as const,
    sessionData,
    payload,
  };
}

export async function requireAdminSession(req: NextRequest) {
  const cookies = parseCookies(req.headers.get('cookie'));
  const bearer = extractBearerToken(req.headers.get('authorization'));
  const token = cookies[ADMIN_COOKIE_NAME] || bearer;

  if (!token) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { ok: false, code: 'ADMIN_UNAUTHORIZED', message: 'Super Admin authentication required.' },
        { status: 401 }
      ),
    };
  }

  const secret = await getSessionSecret();
  const payload = verifyToken<AdminTokenPayload>(token, secret);
  if (!payload || payload.role !== 'admin') {
    return {
      ok: false as const,
      response: NextResponse.json(
        { ok: false, code: 'ADMIN_UNAUTHORIZED', message: 'Super Admin session expired or invalid.' },
        { status: 401 }
      ),
    };
  }

  return {
    ok: true as const,
    admin: payload,
  };
}
