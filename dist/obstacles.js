"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OBSTACLES = exports.ARENA_COLLIDERS = exports.ARENA_SPAWN_POINTS = exports.EYE_HEIGHT = exports.PLAYER_RADIUS = exports.BOUNDARY_LIMIT = exports.ARENA_HALF_SIZE = void 0;
exports.isRayBlockedByColliders = isRayBlockedByColliders;
exports.isSpawnPositionSafe = isSpawnPositionSafe;
exports.getSafeSpawnPoint = getSafeSpawnPoint;
exports.ARENA_HALF_SIZE = 24;
exports.BOUNDARY_LIMIT = 23.4;
exports.PLAYER_RADIUS = 0.4;
exports.EYE_HEIGHT = 1.6;
// Tactical Ground Spawn Points matching client 1:1
exports.ARENA_SPAWN_POINTS = [
    { x: 0, y: exports.EYE_HEIGHT, z: 19.5, yaw: Math.PI }, // North Outpost
    { x: 0, y: exports.EYE_HEIGHT, z: -19.5, yaw: 0 }, // South Outpost
    { x: 19.5, y: exports.EYE_HEIGHT, z: 0, yaw: -Math.PI / 2 }, // East Outpost
    { x: -19.5, y: exports.EYE_HEIGHT, z: 0, yaw: Math.PI / 2 }, // West Outpost
    { x: 14.5, y: exports.EYE_HEIGHT, z: 14.5, yaw: -Math.PI * 0.75 }, // North-East Sector
    { x: -14.5, y: exports.EYE_HEIGHT, z: -14.5, yaw: Math.PI * 0.25 }, // South-West Sector
    { x: -14.5, y: exports.EYE_HEIGHT, z: 14.5, yaw: Math.PI * 0.75 }, // North-West Sector
    { x: 13.0, y: exports.EYE_HEIGHT, z: -13.0, yaw: -Math.PI * 0.25 }, // South-East Sector
    { x: 0, y: exports.EYE_HEIGHT, z: 10.5, yaw: Math.PI }, // North Inner Avenue
    { x: 0, y: exports.EYE_HEIGHT, z: -10.5, yaw: 0 }, // South Inner Avenue
    { x: 10.5, y: exports.EYE_HEIGHT, z: 0, yaw: -Math.PI / 2 }, // East Inner Avenue
    { x: -10.5, y: exports.EYE_HEIGHT, z: 0, yaw: Math.PI / 2 }, // West Inner Avenue
    { x: -9.0, y: exports.EYE_HEIGHT, z: 9.0, yaw: Math.PI * 0.5 }, // West Plaza
    { x: 6.0, y: exports.EYE_HEIGHT, z: -13.0, yaw: -Math.PI * 0.5 }, // East Plaza
    { x: 6.0, y: exports.EYE_HEIGHT, z: 9.0, yaw: -Math.PI * 0.75 }, // North-East Courtyard
    { x: -6.0, y: exports.EYE_HEIGHT, z: -12.0, yaw: Math.PI * 0.25 }, // South-West Courtyard
];
// Every spawn faces the arena centre. (Camera yaw 0 looks down -Z, so the
// heading towards the origin from (x, z) is atan2(x, z).)
for (const p of exports.ARENA_SPAWN_POINTS)
    p.yaw = Math.atan2(p.x, p.z);
// Solid colliders — GENERATED from the client ArenaLayout.ts PROPS_LAYOUT so
// client collision, visuals and server hit-blocking match 1:1.
exports.ARENA_COLLIDERS = [
    { type: "circle", x: 10, z: -10, radius: 1.45, height: 9.4 },
    { type: "box", x: -3, z: 13.8, halfWidth: 2.8, halfDepth: 0.5, rotationY: 0, height: 5 },
    { type: "box", x: -3.5, z: -0.5, halfWidth: 1.45, halfDepth: 2.9, rotationY: 0.25, height: 3 },
    { type: "box", x: 4.5, z: 3.5, halfWidth: 1.45, halfDepth: 2.85, rotationY: -0.4, height: 2.2 },
    { type: "box", x: 6, z: -7.5, halfWidth: 1.45, halfDepth: 2.95, rotationY: 1.1, height: 2 },
    { type: "box", x: -6.5, z: 7.5, halfWidth: 1.35, halfDepth: 2.8, rotationY: 2.3, height: 2.1 },
    { type: "box", x: -11.5, z: 11, halfWidth: 2.95, halfDepth: 1.4, rotationY: 1.5707963267948966, height: 2.6 },
    { type: "box", x: -11.5, z: -11, halfWidth: 2.95, halfDepth: 1.4, rotationY: 0, height: 2.6 },
    { type: "box", x: 11.5, z: 11, halfWidth: 2.95, halfDepth: 1.4, rotationY: 0, height: 2.6 },
    { type: "box", x: 12, z: -4.5, halfWidth: 2.95, halfDepth: 1.4, rotationY: 1.5707963267948966, height: 2.6 },
    { type: "box", x: 0, z: -4.5, halfWidth: 0.85, halfDepth: 0.45, rotationY: 0, height: 1.15 },
    { type: "box", x: -1.6, z: -4.5, halfWidth: 0.85, halfDepth: 0.45, rotationY: 0.1, height: 1.15 },
    { type: "box", x: 2.5, z: -1, halfWidth: 0.8, halfDepth: 0.4, rotationY: 1.5, height: 0.85 },
    { type: "box", x: 0, z: 4.5, halfWidth: 0.85, halfDepth: 0.45, rotationY: 0, height: 1.15 },
    { type: "box", x: -1.5, z: 4.5, halfWidth: 0.55, halfDepth: 0.25, rotationY: -0.1, height: 0.65 },
    { type: "circle", x: 4.2, z: 6.2, radius: 0.42, height: 1.15 },
    { type: "circle", x: 4.8, z: 6.7, radius: 0.42, height: 1.15 },
    { type: "circle", x: -5.5, z: -3.5, radius: 0.42, height: 1.15 },
    { type: "circle", x: -6.1, z: -3.1, radius: 0.42, height: 1.15 },
    { type: "circle", x: -2.8, z: -8.5, radius: 0.42, height: 1.15 },
    { type: "circle", x: 7.5, z: -3, radius: 0.42, height: 1.15 },
    { type: "box", x: 7, z: 4.5, halfWidth: 0.55, halfDepth: 0.65, rotationY: 0.3, height: 0.5 },
    { type: "box", x: 6.8, z: 5.4, halfWidth: 0.45, halfDepth: 0.35, rotationY: 0, height: 0.5 },
    { type: "box", x: -8, z: -5.5, halfWidth: 0.55, halfDepth: 0.65, rotationY: 0.7, height: 0.5 },
    { type: "box", x: -7.5, z: 3.5, halfWidth: 0.5, halfDepth: 0.35, rotationY: -0.3, height: 0.5 },
    { type: "box", x: 8.5, z: -6.5, halfWidth: 0.4, halfDepth: 0.3, rotationY: 0.5, height: 0.45 },
    { type: "box", x: -8.5, z: -8.5, halfWidth: 0.45, halfDepth: 1.7, rotationY: 0.4, height: 0.7 },
    { type: "box", x: 8.5, z: 8, halfWidth: 1.55, halfDepth: 0.65, rotationY: -1.2, height: 1.25 },
    { type: "circle", x: 5.5, z: 7.2, radius: 0.4, height: 0.7 },
    { type: "circle", x: -5, z: -7, radius: 0.4, height: 0.7 },
    { type: "circle", x: 3.8, z: 3.8, radius: 0.28, height: 4.7 },
    { type: "circle", x: -3.8, z: -3.8, radius: 0.28, height: 4.7 },
    { type: "circle", x: 4, z: -4, radius: 0.25, height: 6.6 },
    { type: "circle", x: -4, z: 4, radius: 0.25, height: 6.6 },
    { type: "circle", x: 10, z: 3, radius: 0.25, height: 6.6 },
    { type: "circle", x: -10, z: -3, radius: 0.25, height: 6.6 },
    { type: "circle", x: 3.6, z: -6.5, radius: 0.25, height: 0.8 },
    { type: "circle", x: -3.6, z: 6.5, radius: 0.25, height: 0.8 },
    { type: "box", x: 12, z: 18, halfWidth: 2.95, halfDepth: 1.4, rotationY: 0, height: 2.6 },
    { type: "box", x: -12, z: 18, halfWidth: 1.35, halfDepth: 2.8, rotationY: 1.8, height: 2.1 },
    { type: "circle", x: -18, z: 18, radius: 1.45, height: 9.4 },
    { type: "box", x: -3.5, z: 17, halfWidth: 0.85, halfDepth: 0.45, rotationY: 0, height: 1.15 },
    { type: "circle", x: 3.5, z: 17, radius: 0.42, height: 1.15 },
    { type: "box", x: -12, z: -18, halfWidth: 2.95, halfDepth: 1.4, rotationY: 0, height: 2.6 },
    { type: "box", x: 12, z: -18, halfWidth: 1.45, halfDepth: 2.95, rotationY: -1.2, height: 2 },
    { type: "box", x: 18, z: -18, halfWidth: 0.5, halfDepth: 2.8, rotationY: 0, height: 5 },
    { type: "box", x: 3.5, z: -17, halfWidth: 0.8, halfDepth: 0.4, rotationY: 0, height: 0.85 },
    { type: "circle", x: -3.5, z: -17, radius: 0.42, height: 1.15 },
    { type: "box", x: 18, z: 8, halfWidth: 2.95, halfDepth: 1.4, rotationY: 1.5707963267948966, height: 2.6 },
    { type: "box", x: 18, z: -8, halfWidth: 1.45, halfDepth: 2.9, rotationY: 0, height: 3 },
    { type: "box", x: 17, z: 0, halfWidth: 0.55, halfDepth: 0.65, rotationY: 0, height: 0.5 },
    { type: "box", x: -18, z: -8, halfWidth: 2.95, halfDepth: 1.4, rotationY: 1.5707963267948966, height: 2.6 },
    { type: "box", x: -18, z: 8, halfWidth: 1.45, halfDepth: 2.85, rotationY: 0.5, height: 2.2 },
    { type: "box", x: -17, z: 0, halfWidth: 0.55, halfDepth: 0.65, rotationY: 0.4, height: 0.5 },
];
exports.OBSTACLES = exports.ARENA_COLLIDERS;
// -------------------------------------------------------------
// Raycast 2D Obstacle Block Test
// -------------------------------------------------------------
function isRayBlockedByColliders(origin, dir, maxDist, colliders = exports.ARENA_COLLIDERS) {
    const oy = origin.y ?? 1.6;
    const dy = dir.y ?? 0;
    const horizLen = Math.hypot(dir.x, dir.z);
    if (horizLen < 1e-6)
        return false;
    const dx = dir.x / horizLen;
    const dz = dir.z / horizLen;
    const maxDist2D = maxDist * horizLen;
    for (const c of colliders) {
        let tHit2D = null;
        if (c.type === "circle") {
            const ocX = origin.x - c.x;
            const ocZ = origin.z - c.z;
            const b = ocX * dx + ocZ * dz;
            const disc = b * b - (ocX * ocX + ocZ * ocZ - c.radius * c.radius);
            if (disc >= 0) {
                const sqrtDisc = Math.sqrt(disc);
                const t1 = -b - sqrtDisc;
                const t2 = -b + sqrtDisc;
                if (t1 >= 0)
                    tHit2D = t1;
                else if (t2 >= 0)
                    tHit2D = t2;
            }
        }
        else if (c.type === "box") {
            const cosA = Math.cos(-c.rotationY);
            const sinA = Math.sin(-c.rotationY);
            const localOx = cosA * (origin.x - c.x) - sinA * (origin.z - c.z);
            const localOz = sinA * (origin.x - c.x) + cosA * (origin.z - c.z);
            const localDx = cosA * dx - sinA * dz;
            const localDz = sinA * dx + cosA * dz;
            let tmin = 0;
            let tmax = maxDist2D;
            let missed = false;
            if (Math.abs(localDx) < 1e-6) {
                if (localOx < -c.halfWidth || localOx > c.halfWidth)
                    missed = true;
            }
            else {
                let t1 = (-c.halfWidth - localOx) / localDx;
                let t2 = (c.halfWidth - localOx) / localDx;
                if (t1 > t2)
                    [t1, t2] = [t2, t1];
                tmin = Math.max(tmin, t1);
                tmax = Math.min(tmax, t2);
                if (tmin > tmax)
                    missed = true;
            }
            if (!missed) {
                if (Math.abs(localDz) < 1e-6) {
                    if (localOz < -c.halfDepth || localOz > c.halfDepth)
                        missed = true;
                }
                else {
                    let t1 = (-c.halfDepth - localOz) / localDz;
                    let t2 = (c.halfDepth - localOz) / localDz;
                    if (t1 > t2)
                        [t1, t2] = [t2, t1];
                    tmin = Math.max(tmin, t1);
                    tmax = Math.min(tmax, t2);
                    if (tmin > tmax)
                        missed = true;
                }
            }
            if (!missed && tmin <= tmax && tmax >= 0) {
                tHit2D = tmin > 0 ? tmin : tmax;
            }
        }
        if (tHit2D !== null) {
            const t3D = tHit2D / horizLen;
            // Exclude shooter self-hit near gun muzzle (t3D > 0.4) and verify within maxDist
            if (t3D > 0.4 && t3D < maxDist - 0.05) {
                const bulletY = oy + t3D * dy;
                const obstacleHeight = c.height ?? 3.0;
                if (bulletY >= 0 && bulletY <= obstacleHeight) {
                    return true;
                }
            }
        }
    }
    return false;
}
// -------------------------------------------------------------
// Safe Spawning Helpers
// -------------------------------------------------------------
function isSpawnPositionSafe(x, z, minClearance = 1.0) {
    for (const c of exports.ARENA_COLLIDERS) {
        if (c.type === "circle") {
            const dist = Math.hypot(x - c.x, z - c.z);
            if (dist < c.radius + minClearance)
                return false;
        }
        else if (c.type === "box") {
            const cosA = Math.cos(-c.rotationY);
            const sinA = Math.sin(-c.rotationY);
            const lx = Math.abs(cosA * (x - c.x) - sinA * (z - c.z));
            const lz = Math.abs(sinA * (x - c.x) + cosA * (z - c.z));
            if (lx < c.halfWidth + minClearance && lz < c.halfDepth + minClearance) {
                return false;
            }
        }
    }
    return Math.abs(x) <= exports.BOUNDARY_LIMIT - minClearance && Math.abs(z) <= exports.BOUNDARY_LIMIT - minClearance;
}
/**
 * Pick the spawn point farthest from every living enemy (with a little
 * randomness among the best few so spawns are not predictable).
 */
function getSafeSpawnPoint(avoid = []) {
    const safe = exports.ARENA_SPAWN_POINTS.filter((p) => isSpawnPositionSafe(p.x, p.z, 1.2));
    const pool = safe.length > 0 ? safe : exports.ARENA_SPAWN_POINTS;
    if (avoid.length === 0)
        return pool[Math.floor(Math.random() * pool.length)];
    const scored = pool
        .map((p) => ({
        p,
        score: Math.min(...avoid.map((a) => Math.hypot(p.x - a.x, p.z - a.z))),
    }))
        .sort((a, b) => b.score - a.score);
    const top = scored.slice(0, Math.min(3, scored.length));
    return top[Math.floor(Math.random() * top.length)].p;
}
