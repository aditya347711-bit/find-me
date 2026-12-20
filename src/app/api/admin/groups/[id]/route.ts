import { NextResponse, type NextRequest } from 'next/server';
import { getAdminGroupDetail } from '@/lib/models';
import { requireAdminSession } from '@/lib/routeAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession(req);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const detail = await getAdminGroupDetail(id);
  if (!detail) {
    return NextResponse.json({ ok: false, message: 'Group record not found.' }, { status: 404 });
  }

  return NextResponse.json({ ok: true, ...detail });
}
