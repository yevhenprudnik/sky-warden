import { ardupilotmega, minimal } from 'node-mavlink';

export const toPosition = (message) => {
    return {
        lat: message.lat / 1e7,
        lon: message.lon / 1e7,
        altRelM: message.relativeAlt / 1000,
        groundSpeedMs: Math.hypot(message.vx, message.vy) / 100,
        headingDeg: message.hdg === 65535 ? null : message.hdg / 100,
    };
};

export const toBattery = (message) => {
    return {
        batteryPct: message.batteryRemaining === -1 ? null : message.batteryRemaining,
        batteryV: message.voltageBattery === 65535 ? null : message.voltageBattery / 1000,
    };
};

export const toState = (message) => {
    return {
        mode: ardupilotmega.CopterMode[message.customMode] ?? null,
        armed: (message.baseMode & minimal.MavModeFlag.SAFETY_ARMED) !== 0,
    };
};
