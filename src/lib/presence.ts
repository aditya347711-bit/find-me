import type { Server as SocketIOServer } from 'socket.io';

interface PresenceState {
  io: SocketIOServer | null;
  groupOnlineMembers: Map<string, Map<string, Set<string>>>;
  startedAt: number;
  adminRefreshTimer: NodeJS.Timeout | null;
}

const globalForPresence = globalThis as unknown as {
  __findMePresence?: PresenceState;
};

function getState(): PresenceState {
  if (!globalForPresence.__findMePresence) {
    globalForPresence.__findMePresence = {
      io: null,
      groupOnlineMembers: new Map(),
      startedAt: Date.now(),
      adminRefreshTimer: null,
    };
  }
  return globalForPresence.__findMePresence;
}

export function setSocketIO(io: SocketIOServer): void {
  getState().io = io;
}

export function getSocketIO(): SocketIOServer | null {
  return getState().io;
}

export function getServerUptimeSeconds(): number {
  return Math.floor((Date.now() - getState().startedAt) / 1000);
}

export function addOnlineSocket(groupId: string, memberId: string, socketId: string): void {
  const { groupOnlineMembers } = getState();
  if (!groupOnlineMembers.has(groupId)) {
    groupOnlineMembers.set(groupId, new Map());
  }
  const memberMap = groupOnlineMembers.get(groupId)!;
  if (!memberMap.has(memberId)) {
    memberMap.set(memberId, new Set());
  }
  memberMap.get(memberId)!.add(socketId);
}

export function removeOnlineSocket(groupId: string, memberId: string, socketId: string): void {
  const { groupOnlineMembers } = getState();
  const memberMap = groupOnlineMembers.get(groupId);
  if (!memberMap) return;
  const sockets = memberMap.get(memberId);
  if (sockets) {
    sockets.delete(socketId);
    if (sockets.size === 0) {
      memberMap.delete(memberId);
    }
  }
  if (memberMap.size === 0) {
    groupOnlineMembers.delete(groupId);
  }
}

export function getOnlineMemberIdsForGroup(groupId: string): Set<string> {
  const memberMap = getState().groupOnlineMembers.get(groupId);
  if (!memberMap) return new Set();
  return new Set(memberMap.keys());
}

export function getTotalLiveOnlineUsers(): number {
  let total = 0;
  for (const memberMap of getState().groupOnlineMembers.values()) {
    total += memberMap.size;
  }
  return total;
}

export function getLiveSocketCount(): number {
  const io = getSocketIO();
  return io ? io.engine.clientsCount : 0;
}

export function broadcastPresence(groupId: string): void {
  const io = getSocketIO();
  if (!io) return;
  const onlineIds = Array.from(getOnlineMemberIdsForGroup(groupId));
  io.to(`group:${groupId}`).emit('presence:update', {
    onlineMemberIds: onlineIds,
    onlineCount: onlineIds.length,
  });
}

export function emitToGroup(groupId: string, event: string, payload: unknown): void {
  const io = getSocketIO();
  if (!io) return;
  io.to(`group:${groupId}`).emit(event, payload);
}

export function notifyAdminRefresh(): void {
  const state = getState();
  if (!state.io || state.adminRefreshTimer) return;
  state.adminRefreshTimer = setTimeout(() => {
    state.adminRefreshTimer = null;
    state.io?.to('admin').emit('admin:refresh', { timestamp: Date.now() });
  }, 100);
  state.adminRefreshTimer.unref();
}

export function closeGroupSockets(groupId: string, reason: string, message: string): void {
  const state = getState();
  const io = state.io;
  if (io) {
    const room = `group:${groupId}`;
    io.to(room).emit('chat:deleted', { groupId, reason, message });
    const roomSet = io.sockets.adapter.rooms.get(room);
    if (roomSet) {
      for (const sid of Array.from(roomSet)) {
        const sock = io.sockets.sockets.get(sid);
        if (sock) {
          sock.leave(room);
          sock.disconnect(true);
        }
      }
    }
  }
  state.groupOnlineMembers.delete(groupId);
}
