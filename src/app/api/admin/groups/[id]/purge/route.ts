import { NextResponse, type NextRequest } from 'next/server';
import { purgeGroupForever } from '@/lib/models';
import { closeGroupSockets, notifyAdminRefresh } from '@/lib/presence';
import { requireAdminSession } from '@/lib/routeAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession(req);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const result = await purgeGroupForever(id);
  if (!result.ok) {
    return NextResponse.json({ ok: false, message: result.message }, { status: result.statusCode });
  }

  closeGroupSockets(id, 'purged', 'This group record was permanently deleted.');
  notifyAdminRefresh();

  return NextResponse.json({ ok: true, message: 'Group permanently deleted.' });
}
