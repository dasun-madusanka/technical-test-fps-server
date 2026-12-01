"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Matchmaker = void 0;
class Matchmaker {
    constructor() {
        this.queue = [];
    }
    enqueue(player) {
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
    dequeue(userId, socketId) {
        this.queue = this.queue.filter((p) => p.userId !== userId || (socketId !== undefined && p.socketId !== socketId));
    }
    tryMatch(isConnected) {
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
exports.Matchmaker = Matchmaker;
