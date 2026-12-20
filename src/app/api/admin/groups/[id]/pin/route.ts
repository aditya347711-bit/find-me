import { NextResponse, type NextRequest } from 'next/server';
import { resetGroupPinByAdmin } from '@/lib/models';
import { emitToGroup, notifyAdminRefresh } from '@/lib/presence';
import { requireAdminSession } from '@/lib/routeAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession(req);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const body = (await req.json()) as { newPin?: string };
  const result = await resetGroupPinByAdmin(id, body?.newPin);
  if (!result.ok) {
    return NextResponse.json({ ok: false, message: result.message }, { status: result.statusCode });
  }

  emitToGroup(id, 'message:new', result.systemMessage);
  notifyAdminRefresh();

  return NextResponse.json({ ok: true, message: 'Group PIN updated successfully.' });
}
