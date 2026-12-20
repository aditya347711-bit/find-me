import { NextResponse, type NextRequest } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  checkRateLimit,
  getClientIp,
  signToken,
} from '@/lib/auth';
import {
  getAdminUsername,
  getSessionSecret,
  logAudit,
  verifyAdminCredentials,
} from '@/lib/models';
import { notifyAdminRefresh } from '@/lib/presence';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    if (!checkRateLimit(`admin-login:${ip}`, { windowMs: 5 * 60 * 1000, max: 30 })) {
      return NextResponse.json(
        { ok: false, message: 'Too many login attempts. Please wait a few minutes.' },
        { status: 429 }
      );
    }

    const body = (await req.json()) as { username?: string; password?: string };
    const valid = await verifyAdminCredentials(body?.username, body?.password);
    if (!valid) {
      return NextResponse.json(
        { ok: false, message: 'Invalid Super Admin username or password.' },
        { status: 401 }
      );
    }

    const adminUsername = await getAdminUsername();
    const secret = await getSessionSecret();
    const token = signToken(
      { role: 'admin', username: adminUsername },
      secret,
      1000 * 60 * 60 * 12
    );

    await logAudit({
      eventType: 'admin_login',
      actorName: adminUsername,
      details: `Super Admin "${adminUsername}" signed into the dashboard.`,
    });
    notifyAdminRefresh();

    const response = NextResponse.json({
      ok: true,
      username: adminUsername,
    });
    response.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 12,
    });

    return response;
  } catch {
    return NextResponse.json({ ok: false, message: 'Admin login failed.' }, { status: 500 });
  }
}
