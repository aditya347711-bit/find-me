import { NextResponse, type NextRequest } from 'next/server';
import { restoreGroupFromBin } from '@/lib/models';
import { notifyAdminRefresh } from '@/lib/presence';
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
  const result = await restoreGroupFromBin(id);
  if (!result.ok) {
    return NextResponse.json({ ok: false, message: result.message }, { status: result.statusCode });
  }

  notifyAdminRefresh();
  return NextResponse.json({ ok: true, group: result.group, message: 'Group restored to Active status.' });
}
