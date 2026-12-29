import { ardupilotmega, common, minimal } from 'node-mavlink';

const { Heartbeat, MavModeFlag } = minimal;
const { GlobalPositionInt, SysStatus } = common;

export function createTelemetryBuilder() {
    let battery = { batteryPct: null, batteryV: null };
    let state = { mode: null, armed: null };

    function update(message) {
        if (message instanceof Heartbeat) {
            state = toState(message);
        }

        if (message instanceof SysStatus) {
            battery = toBattery(message);
        }

        if (message instanceof GlobalPositionInt && hasPosition(message)) {
            return { ...toPosition(message), ...battery, ...state };
        }

        return null;
    }

    return { update };
}

function hasPosition(message) {
    return message.lat !== 0 || message.lon !== 0;
}

function toPosition(message) {
    return {
        lat: message.lat / 1e7,
        lon: message.lon / 1e7,
        altRelM: message.relativeAlt / 1000,
        groundSpeedMs: Math.hypot(message.vx, message.vy) / 100,
        headingDeg: message.hdg === 65535 ? null : message.hdg / 100,
    };
}

function toBattery(message) {
    return {
        batteryPct: message.batteryRemaining === -1 ? null : message.batteryRemaining,
        batteryV: message.voltageBattery === 65535 ? null : message.voltageBattery / 1000,
    };
}

function toState(message) {
    return {
        mode: ardupilotmega.CopterMode[message.customMode] ?? null,
        armed: (message.baseMode & MavModeFlag.SAFETY_ARMED) !== 0,
    };
}
