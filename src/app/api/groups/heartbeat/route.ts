import { NextResponse, type NextRequest } from 'next/server';
import { touchMemberPresence } from '@/lib/models';
import { requireMemberSession } from '@/lib/routeAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const auth = await requireMemberSession(req);
  if (!auth.ok) return auth.response;

  await touchMemberPresence(auth.sessionData.member.id);
  return NextResponse.json({ ok: true });
}
