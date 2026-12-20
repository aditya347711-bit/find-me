import { NextResponse, type NextRequest } from 'next/server';
import { getAdminDashboardData } from '@/lib/models';
import { getMongoModeLabel } from '@/lib/mongodb';
import {
  getLiveSocketCount,
  getServerUptimeSeconds,
  getSocketIO,
  getTotalLiveOnlineUsers,
} from '@/lib/presence';
import { requireAdminSession } from '@/lib/routeAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireAdminSession(req);
  if (!auth.ok) return auth.response;

  const search = req.nextUrl.searchParams.get('search') || '';
  const data = await getAdminDashboardData(search);
  const hasSocketServer = Boolean(getSocketIO());
  const liveOnlineUsers = hasSocketServer
    ? getTotalLiveOnlineUsers()
    : data.activeGroups.reduce((sum, g) => sum + g.onlineCount, 0);

  return NextResponse.json({
    ok: true,
    username: auth.admin.username,
    stats: {
      ...data.stats,
      liveOnlineUsers,
      liveSockets: getLiveSocketCount(),
      uptimeSeconds: getServerUptimeSeconds(),
      mongoMode: getMongoModeLabel(),
    },
    activeGroups: data.activeGroups,
    binGroups: data.binGroups,
    auditLogs: data.auditLogs,
  });
}
