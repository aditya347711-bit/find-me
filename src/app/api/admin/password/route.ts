import { NextResponse, type NextRequest } from 'next/server';
import { updateAdminPassword } from '@/lib/models';
import { notifyAdminRefresh } from '@/lib/presence';
import { requireAdminSession } from '@/lib/routeAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const auth = await requireAdminSession(req);
  if (!auth.ok) return auth.response;

  const body = (await req.json()) as { currentPassword?: string; newPassword?: string };
  const result = await updateAdminPassword(body?.currentPassword, body?.newPassword);
  if (!result.ok) {
    return NextResponse.json({ ok: false, message: result.message }, { status: result.statusCode });
  }

  notifyAdminRefresh();
  return NextResponse.json({ ok: true, message: 'Super Admin password updated successfully.' });
}
