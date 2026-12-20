import { NextResponse } from 'next/server';
import { getMongoModeLabel } from '@/lib/mongodb';
import {
  getLiveSocketCount,
  getServerUptimeSeconds,
  getTotalLiveOnlineUsers,
} from '@/lib/presence';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    ok: true,
    uptimeSeconds: getServerUptimeSeconds(),
    liveSockets: getLiveSocketCount(),
    liveOnlineUsers: getTotalLiveOnlineUsers(),
    mongoMode: getMongoModeLabel(),
  });
}
