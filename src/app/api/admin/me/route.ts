import { NextResponse, type NextRequest } from 'next/server';
import { requireAdminSession } from '@/lib/routeAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireAdminSession(req);
  if (!auth.ok) return auth.response;
  return NextResponse.json({ ok: true, username: auth.admin.username });
}
