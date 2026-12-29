const START_PCT = 25;
const END_PCT = 30;

export function trackLowBattery(events) {
    const lowBattery = new Map();

    function onTelemetry({ droneId, ts, batteryPct }) {
        if (batteryPct === null) return;

        if (batteryPct < START_PCT && lowBattery.get(droneId) !== true) {
            lowBattery.set(droneId, true);
            events.start(droneId, 'LOW_BATTERY', ts, { batteryPct });
        }
        if (batteryPct > END_PCT && lowBattery.get(droneId) !== false) {
            lowBattery.set(droneId, false);
            events.end(droneId, 'LOW_BATTERY', ts);
        }
    }

    return { onTelemetry };
}
