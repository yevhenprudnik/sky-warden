const LOW_BATTERY_START_PCT = 25;
const LOW_BATTERY_END_PCT = 30;

export function trackEvents(store) {
    const lowBattery = new Map();
    const waitingStatuses = new Map();
    let ingestStatus = null;

    function onTelemetry({ droneId, ts, batteryPct }) {
        if (batteryPct === null) return;

        if (batteryPct < LOW_BATTERY_START_PCT && lowBattery.get(droneId) !== true) {
            lowBattery.set(droneId, true);
            store.start(droneId, 'LOW_BATTERY', ts, { batteryPct });
        }
        if (batteryPct > LOW_BATTERY_END_PCT && lowBattery.get(droneId) !== false) {
            lowBattery.set(droneId, false);
            store.end(droneId, 'LOW_BATTERY', ts);
        }
    }

    function onDroneStatus(droneId, { status, ts }) {
        if (ingestStatus === 'offline') return;

        if (ingestStatus === null) {
            waitingStatuses.set(droneId, { status, ts });
        } else if (status === 'online') {
            store.end(droneId, 'LINK_LOST', ts);
        } else {
            store.start(droneId, 'LINK_LOST', ts, { source: 'drone' });
        }
    }

    function onIngestStatus(status) {
        ingestStatus = status;

        if (status === 'offline') {
            store.startForAll('LINK_LOST', new Date().toISOString(), { source: 'ingest' });
        } else {
            for (const [droneId, droneStatus] of waitingStatuses) {
                onDroneStatus(droneId, droneStatus);
            }
        }
        waitingStatuses.clear();
    }

    return { onTelemetry, onDroneStatus, onIngestStatus };
}
