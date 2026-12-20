import { NextResponse, type NextRequest } from 'next/server';
import { getAdminDashboardData } from '@/lib/models';
import { requireAdminSession } from '@/lib/routeAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireAdminSession(req);
  if (!auth.ok) return auth.response;

  const data = await getAdminDashboardData('');
  const payload = JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      ...data,
    },
    null,
    2
  );

  return new NextResponse(payload, {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="findme-export-${Date.now()}.json"`,
    },
  });
}
