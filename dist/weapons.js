"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_LOADOUT = exports.WEAPON_PROFILES = void 0;
exports.resolveLoadout = resolveLoadout;
exports.damageAtDistance = damageAtDistance;
exports.WEAPON_PROFILES = {
    rifle: {
        key: "rifle",
        slot: "primary",
        damage: 20,
        fireRate: 750,
        magazineSize: 30,
        reloadMs: 1600,
        range: 90,
        headshotMultiplier: 1.8,
        pellets: 1,
        falloffStart: 30,
        minDamageScale: 0.7,
    },
    sniper: {
        key: "sniper",
        slot: "primary",
        damage: 90,
        fireRate: 60,
        magazineSize: 5,
        reloadMs: 2200,
        range: 150,
        headshotMultiplier: 2.5,
        pellets: 1,
        falloffStart: 150,
        minDamageScale: 1,
    },
    pistol: {
        key: "pistol",
        slot: "secondary",
        damage: 25,
        fireRate: 400,
        magazineSize: 12,
        reloadMs: 1200,
        range: 60,
        headshotMultiplier: 2,
        pellets: 1,
        falloffStart: 20,
        minDamageScale: 0.6,
    },
    // Stored as "knife" in the DB but it is the blocky shotgun model ("Shotgun").
    knife: {
        key: "knife",
        slot: "melee",
        damage: 96, // 8 pellets x 12
        fireRate: 75,
        magazineSize: 6,
        reloadMs: 2000,
        range: 28,
        headshotMultiplier: 1.5,
        pellets: 8,
        falloffStart: 7,
        minDamageScale: 0.25,
    },
};
exports.DEFAULT_LOADOUT = ["rifle", "pistol", "knife"];
/** Resolve a client-sent loadout (keys only) into trusted profiles. */
function resolveLoadout(input) {
    const keys = [];
    if (Array.isArray(input)) {
        for (const item of input.slice(0, 3)) {
            const key = typeof item === "string"
                ? item
                : item && typeof item === "object" && typeof item.key === "string"
                    ? item.key
                    : null;
            keys.push(key && exports.WEAPON_PROFILES[key] ? key : "");
        }
    }
    return exports.DEFAULT_LOADOUT.map((fallback, i) => {
        const key = keys[i];
        const profile = key ? exports.WEAPON_PROFILES[key] : undefined;
        // Make sure each slot holds a weapon of the right category.
        if (profile && profile.slot === exports.WEAPON_PROFILES[fallback].slot)
            return profile;
        return exports.WEAPON_PROFILES[fallback];
    });
}
function damageAtDistance(w, distance) {
    const perPellet = w.damage / w.pellets;
    if (distance <= w.falloffStart)
        return perPellet;
    const t = Math.min(1, (distance - w.falloffStart) / Math.max(1, w.range - w.falloffStart));
    return perPellet * (1 - t * (1 - w.minDamageScale));
}
