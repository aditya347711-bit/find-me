import { NextResponse, type NextRequest } from 'next/server';
import { cleanText } from '@/lib/auth';
import { addMessageRecord, logAudit } from '@/lib/models';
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
  const body = (await req.json()) as { message?: string };
  const text = cleanText(body?.message, 500);
  if (!text) {
    return NextResponse.json({ ok: false, message: 'Notice message cannot be empty.' }, { status: 400 });
  }

  const result = await addMessageRecord({
    groupId: id,
    memberId: null,
    senderName: 'Super Admin',
    senderPhone: '',
    content: `[Admin Notice] ${text}`,
    isSystem: true,
  });

  if (!result.ok) {
    return NextResponse.json({ ok: false, message: result.message }, { status: 404 });
  }

  await logAudit({
    eventType: 'admin_broadcast',
    groupId: id,
    actorName: auth.admin.username,
    details: `Sent admin notice to group ${id}: "${text}"`,
  });

  emitToGroup(id, 'message:new', result.message);
  notifyAdminRefresh();

  return NextResponse.json({ ok: true, message: 'Admin notice sent to live chat.' });
}
