import { NextResponse, type NextRequest } from 'next/server';
import { checkRateLimit, getClientIp, signToken } from '@/lib/auth';
import {
  attachOnlineStatus,
  authenticateMemberLogin,
  getSessionSecret,
} from '@/lib/models';
import { notifyAdminRefresh } from '@/lib/presence';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    if (!checkRateLimit(`member-login:${ip}`, { windowMs: 5 * 60 * 1000, max: 40 })) {
      return NextResponse.json(
        {
          ok: false,
          code: 'RATE_LIMITED',
          message: 'Too many login attempts. Please wait a few minutes and try again.',
        },
        { status: 429 }
      );
    }

    const body = (await req.json()) as { phone?: string; pin?: string };
    const result = await authenticateMemberLogin({
      phone: body?.phone,
      pin: body?.pin,
    });

    if (!result.ok) {
      return NextResponse.json(
        {
          ok: false,
          code: result.code,
          suggestCreate: result.suggestCreate,
          message: result.message,
        },
        { status: result.statusCode }
      );
    }

    const secret = await getSessionSecret();
    const token = signToken(
      {
        role: 'member',
        groupId: result.group.id,
        memberId: result.member.id,
      },
      secret
    );

    notifyAdminRefresh();

    return NextResponse.json({
      ok: true,
      token,
      group: result.group,
      member: result.member,
      members: attachOnlineStatus(result.group.id, result.members),
      messages: result.messages,
    });
  } catch {
    return NextResponse.json(
      { ok: false, code: 'SERVER_ERROR', message: 'Login failed due to a server error.' },
      { status: 500 }
    );
  }
}
