import { NextResponse, type NextRequest } from 'next/server';
import { emptyBinForever } from '@/lib/models';
import { notifyAdminRefresh } from '@/lib/presence';
import { requireAdminSession } from '@/lib/routeAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const auth = await requireAdminSession(req);
  if (!auth.ok) return auth.response;

  const result = await emptyBinForever();
  notifyAdminRefresh();

  return NextResponse.json({
    ok: true,
    purgedCount: result.purgedCount,
    message: `Permanently purged ${result.purgedCount} deleted record(s) from Bin.`,
  });
}
