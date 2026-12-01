"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const http_1 = __importDefault(require("http"));
const socket_io_1 = require("socket.io");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const GameRoom_1 = require("./GameRoom");
const matchmaking_1 = require("./matchmaking");
const PORT = Number(process.env.PORT || 4000);
const JWT_SECRET = process.env.JWT_SECRET;
// Comma separated list, e.g. "https://my-game.vercel.app,http://localhost:3000"
const CLIENT_ORIGINS = (process.env.CLIENT_ORIGIN || "http://localhost:3000")
    .split(",")
    .map((o) => o.trim().replace(/\/$/, ""))
    .filter(Boolean);
const MAX_ARENA_PLAYERS = 8;
const MAX_PRIVATE_PLAYERS = 2;
if (!JWT_SECRET) {
    console.error("JWT_SECRET is not set. Refusing to start.");
    process.exit(1);
}
const app = (0, express_1.default)();
app.disable("x-powered-by");
const server = http_1.default.createServer(app);
const io = new socket_io_1.Server(server, {
    cors: { origin: CLIENT_ORIGINS, credentials: true },
    pingInterval: 10000,
    pingTimeout: 8000,
    maxHttpBufferSize: 16 * 1024, // game messages are tiny; reject floods
});
app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && CLIENT_ORIGINS.includes(origin)) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Vary", "Origin");
    }
    next();
});
app.get("/", (_req, res) => res.json({ ok: true, service: "fps-game-server" }));
app.get("/health", (_req, res) => res.json({ ok: true, uptime: Math.round(process.uptime()) }));
app.get("/stats", (_req, res) => res.json({
    onlinePlayers: io.engine.clientsCount,
    activeRooms: rooms.size,
    arenaPlayers: [...rooms.values()]
        .filter((r) => r.isPublicArena)
        .reduce((n, r) => n + r.playerCount, 0),
}));
const rooms = new Map();
const socketToRoom = new Map();
const matchmaker = new matchmaking_1.Matchmaker();
function roomEmitter(roomId) {
    return (event, payload) => io.to(roomId).emit(event, payload);
}
function leaveCurrentRoom(socket, exceptRoomId) {
    const currentRoomId = socketToRoom.get(socket.id);
    if (!currentRoomId || currentRoomId === exceptRoomId)
        return;
    socket.leave(currentRoomId);
    socketToRoom.delete(socket.id);
    const room = rooms.get(currentRoomId);
    if (!room)
        return;
    const { userId } = socket.data;
    // Only remove the player if this socket still owns that seat (a reconnect
    // from a new socket must not be kicked by the old socket's disconnect).
    const p = room.players.get(userId);
    if (p && p.socketId === socket.id)
        room.handleDisconnect(userId);
    if (room.players.size === 0) {
        room.destroy();
        rooms.delete(currentRoomId);
    }
}
function sanitizeText(input, max) {
    if (typeof input !== "string")
        return "";
    // strip control chars, collapse whitespace
    // eslint-disable-next-line no-control-regex
    return input.replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
}
function loadoutFrom(data) {
    if (!data || typeof data !== "object")
        return undefined;
    return data.inventory;
}
/** Wrap a handler so a malformed payload can never crash the process. */
function safe(name, fn) {
    return (...args) => {
        try {
            fn(...args);
        }
        catch (err) {
            console.error(`[socket:${name}]`, err);
        }
    };
}
// simple per-socket flood protection for chat
const lastChatAt = new Map();
io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token || typeof token !== "string")
        return next(new Error("No token provided"));
    try {
        const payload = jsonwebtoken_1.default.verify(token, JWT_SECRET);
        socket.data.userId = String(payload.userId);
        socket.data.username = sanitizeText(payload.username, 24) || "Player";
        socket.data.isGuest = payload.isGuest === true;
        next();
    }
    catch {
        next(new Error("Invalid token"));
    }
});
io.on("connection", (socket) => {
    const { userId, username, isGuest } = socket.data;
    const membersOnly = (feature) => {
        if (!isGuest)
            return false;
        socket.emit("room:error", { message: `Sign in to use ${feature}.`, membersOnly: true });
        return true;
    };
    const currentRoom = () => {
        const id = socketToRoom.get(socket.id);
        return id ? rooms.get(id) : undefined;
    };
    // Latency probe used for the HUD ping meter and server lag compensation.
    socket.on("net:ping", safe("net:ping", (clientTime, ack) => {
        if (typeof ack === "function")
            ack({ clientTime, serverTime: Date.now() });
    }));
    socket.on("net:rtt", safe("net:rtt", (rtt) => currentRoom()?.setRtt(userId, rtt)));
    socket.on("queue:join", safe("queue:join", (data) => {
        if (membersOnly("ranked 1v1"))
            return;
        leaveCurrentRoom(socket);
        matchmaker.enqueue({ userId, username, socketId: socket.id, inventory: loadoutFrom(data) });
        const match = matchmaker.tryMatch((id) => io.sockets.sockets.has(id));
        if (!match) {
            socket.emit("queue:waiting", { position: matchmaker.queueLength() });
            return;
        }
        const [a, b] = match;
        const roomId = `duel_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const room = new GameRoom_1.GameRoom(roomId, roomEmitter(roomId), "duel");
        room.addPlayer(a.userId, a.socketId, a.username, 0, a.inventory);
        room.addPlayer(b.userId, b.socketId, b.username, 1, b.inventory);
        room.startMatch();
        rooms.set(roomId, room);
        for (const p of [a, b]) {
            const s = io.sockets.sockets.get(p.socketId);
            if (s) {
                leaveCurrentRoom(s, roomId);
                s.join(roomId);
                socketToRoom.set(p.socketId, roomId);
            }
        }
        io.to(roomId).emit("match:found", room.describe());
    }));
    socket.on("queue:leave", safe("queue:leave", () => matchmaker.dequeue(userId)));
    socket.on("arena:join", safe("arena:join", (data) => {
        matchmaker.dequeue(userId);
        let publicRoom = null;
        let publicRoomId = null;
        const cur = currentRoom();
        if (cur && cur.isPublicArena && !cur.isDestroyed) {
            publicRoom = cur;
            publicRoomId = cur.id;
        }
        if (!publicRoom) {
            // Prefer the fullest non-full arena so players actually meet each other.
            let best = null;
            for (const room of rooms.values()) {
                if (!room.isPublicArena || room.isDestroyed || room.players.size === 0)
                    continue;
                if (!room.players.has(userId) && room.players.size >= MAX_ARENA_PLAYERS)
                    continue;
                if (!best || room.players.size > best.players.size)
                    best = room;
            }
            if (best) {
                publicRoom = best;
                publicRoomId = best.id;
            }
        }
        if (!publicRoom || !publicRoomId) {
            publicRoomId = `arena_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
            publicRoom = new GameRoom_1.GameRoom(publicRoomId, roomEmitter(publicRoomId), "arena");
            rooms.set(publicRoomId, publicRoom);
        }
        leaveCurrentRoom(socket, publicRoomId);
        publicRoom.addPlayer(userId, socket.id, username, publicRoom.players.size, loadoutFrom(data));
        socket.join(publicRoomId);
        socketToRoom.set(socket.id, publicRoomId);
        socket.emit("match:found", {
            ...publicRoom.describe(),
            intermission: publicRoom.isMatchOver ? publicRoom.secondsUntilNextRound : 0,
        });
        socket.to(publicRoomId).emit("room:playerJoinedArena", { userId, username });
    }));
    socket.on("player:move", safe("player:move", (data) => currentRoom()?.updateMovement(userId, data)));
    socket.on("player:shoot", safe("player:shoot", (data) => currentRoom()?.handleShoot(userId, data)));
    socket.on("player:reload", safe("player:reload", () => currentRoom()?.reload(userId)));
    socket.on("player:switchWeapon", safe("player:switchWeapon", (data) => {
        const slot = data && typeof data === "object" ? data.slot : undefined;
        currentRoom()?.switchWeapon(userId, slot);
    }));
    socket.on("room:create", safe("room:create", (data) => {
        if (membersOnly("private lobbies"))
            return;
        leaveCurrentRoom(socket);
        const roomCode = generateRoomCode();
        const room = new GameRoom_1.GameRoom(roomCode, roomEmitter(roomCode), "private");
        room.addPlayer(userId, socket.id, username, 0, loadoutFrom(data));
        rooms.set(roomCode, room);
        socket.join(roomCode);
        socketToRoom.set(socket.id, roomCode);
        socket.emit("room:created", { roomCode, players: room.lobbyPlayers() });
    }));
    socket.on("room:join", safe("room:join", (data) => {
        const code = data && typeof data === "object" ? sanitizeText(data.roomCode, 8).toUpperCase() : "";
        const room = rooms.get(code);
        if (!room || room.isPublicArena || room.kind === "duel") {
            socket.emit("room:error", { message: "Room not found." });
            return;
        }
        if (!room.players.has(userId) && room.players.size >= MAX_PRIVATE_PLAYERS) {
            socket.emit("room:error", { message: "Room is full." });
            return;
        }
        if (room.hasStarted && !room.players.has(userId)) {
            socket.emit("room:error", { message: "Match already in progress." });
            return;
        }
        leaveCurrentRoom(socket, code);
        room.addPlayer(userId, socket.id, username, room.players.size, loadoutFrom(data));
        socket.join(code);
        socketToRoom.set(socket.id, code);
        io.to(code).emit("room:playerJoined", { players: room.lobbyPlayers(), hostId: room.hostId });
    }));
    socket.on("room:ready", safe("room:ready", (data) => {
        const room = currentRoom();
        if (!room)
            return;
        const ready = !!(data && typeof data === "object" && data.ready);
        room.setReady(userId, ready);
        io.to(room.id).emit("room:playerReady", { userId, ready });
        io.to(room.id).emit("room:playerJoined", { players: room.lobbyPlayers(), hostId: room.hostId });
    }));
    socket.on("room:start", safe("room:start", () => {
        const room = currentRoom();
        if (!room || room.isPublicArena || room.hasStarted)
            return;
        if (room.hostId !== userId) {
            socket.emit("room:error", { message: "Only the host can start the match.", soft: true });
            return;
        }
        if (room.players.size < 2) {
            socket.emit("room:error", { message: "Need 2 players to start.", soft: true });
            return;
        }
        room.startMatch();
        io.to(room.id).emit("match:found", room.describe());
    }));
    socket.on("room:chat", safe("room:chat", (data) => {
        const room = currentRoom();
        if (!room)
            return;
        const now = Date.now();
        if (now - (lastChatAt.get(socket.id) ?? 0) < 400)
            return;
        lastChatAt.set(socket.id, now);
        const message = sanitizeText(data && typeof data === "object" ? data.message : "", 200);
        if (!message)
            return;
        io.to(room.id).emit("room:chatMessage", { username, message, timestamp: now });
    }));
    socket.on("room:leave", safe("room:leave", () => leaveCurrentRoom(socket)));
    socket.on("match:enter", safe("match:enter", (data) => {
        const code = data && typeof data === "object" ? sanitizeText(data.roomCode, 64) : "";
        const room = rooms.get(code);
        if (!room) {
            socket.emit("room:error", { message: "Match not found." });
            return;
        }
        const player = room.players.get(userId);
        if (!player) {
            socket.emit("room:error", { message: "You are not part of this match." });
            return;
        }
        leaveCurrentRoom(socket, code);
        player.socketId = socket.id;
        player.connected = true;
        socket.join(code);
        socketToRoom.set(socket.id, code);
        socket.emit("match:found", room.describe());
    }));
    socket.on("disconnect", safe("disconnect", () => {
        matchmaker.dequeue(userId, socket.id);
        lastChatAt.delete(socket.id);
        leaveCurrentRoom(socket);
    }));
});
function generateRoomCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no ambiguous chars like O/0, I/1
    let code = "";
    for (let i = 0; i < 5; i++)
        code += chars[Math.floor(Math.random() * chars.length)];
    return rooms.has(code) ? generateRoomCode() : code;
}
process.on("uncaughtException", (err) => console.error("[uncaughtException]", err));
process.on("unhandledRejection", (err) => console.error("[unhandledRejection]", err));
function shutdown(signal) {
    console.log(`${signal} received, shutting down…`);
    io.emit("server:shutdown", { message: "Server restarting, please rejoin in a moment." });
    for (const room of rooms.values())
        room.destroy();
    io.close();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 3000).unref();
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
/**
 * Keep-awake for hosts that sleep idle free instances (e.g. Render: 15 min).
 * Render sets RENDER_EXTERNAL_URL automatically; elsewhere set KEEP_AWAKE_URL.
 * The request goes through the public URL so it counts as inbound traffic.
 * Disable with KEEP_AWAKE=false.
 */
function startKeepAwake() {
    const base = (process.env.KEEP_AWAKE_URL || process.env.RENDER_EXTERNAL_URL || "").replace(/\/$/, "");
    if (!base || process.env.KEEP_AWAKE === "false")
        return;
    const minutes = Math.max(1, Number(process.env.KEEP_AWAKE_INTERVAL_MIN) || 10);
    const ping = async () => {
        try {
            const res = await fetch(`${base}/health`, { signal: AbortSignal.timeout(15000) });
            if (!res.ok)
                console.warn(`[keep-awake] ${base}/health -> HTTP ${res.status}`);
        }
        catch (err) {
            console.warn("[keep-awake] ping failed:", err.message);
        }
    };
    setInterval(ping, minutes * 60 * 1000).unref();
    console.log(`[keep-awake] pinging ${base}/health every ${minutes} min`);
}
server.listen(PORT, () => {
    console.log(`Game server listening on port ${PORT} (origins: ${CLIENT_ORIGINS.join(", ")})`);
    startKeepAwake();
});
