import { NextResponse, type NextRequest } from 'next/server';
import { softDeleteGroup } from '@/lib/models';
import { closeGroupSockets, notifyAdminRefresh } from '@/lib/presence';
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
  let reason = 'Moved to bin by Super Admin';
  try {
    const body = (await req.json()) as { reason?: string } | null;
    if (body?.reason) reason = body.reason;
  } catch {
    // Empty body is fine
  }

  const result = await softDeleteGroup({
    groupId: id,
    deletedBy: 'admin',
    reason,
  });

  if (!result.ok) {
    return NextResponse.json({ ok: false, message: result.message }, { status: result.statusCode });
  }

  closeGroupSockets(id, 'deleted_by_admin', 'This chat was closed and moved to the Bin by Super Admin.');
  notifyAdminRefresh();

  return NextResponse.json({ ok: true, message: 'Group moved to Bin.' });
}
