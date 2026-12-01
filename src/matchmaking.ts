interface QueuedPlayer {
  userId: string;
  username: string;
  socketId: string;
  inventory?: unknown;
}

export class Matchmaker {
  private queue: QueuedPlayer[] = [];

  enqueue(player: QueuedPlayer) {
    const existing = this.queue.find((p) => p.userId === player.userId);
    if (existing) {
      // Same user re-queued from a new socket: keep their place, update socket.
      existing.socketId = player.socketId;
      existing.inventory = player.inventory;
      return;
    }
    this.queue.push(player);
  }

  /** Remove a user; when socketId is given only remove if that socket owns the entry. */
  dequeue(userId: string, socketId?: string) {
    this.queue = this.queue.filter((p) => p.userId !== userId || (socketId !== undefined && p.socketId !== socketId));
  }

  tryMatch(isConnected: (socketId: string) => boolean): [QueuedPlayer, QueuedPlayer] | null {
    this.queue = this.queue.filter((p) => isConnected(p.socketId));
    if (this.queue.length >= 2) {
      const [a, b] = this.queue.splice(0, 2);
      return [a, b];
    }
    return null;
  }

  queueLength() {
    return this.queue.length;
  }
}
