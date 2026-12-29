export function trackDroneStates(onChange) {
    const drones = new Map();
    let ingest = { status: null, ts: null };

    function update(droneId, changes) {
        const current = drones.get(droneId) ?? {
            droneId,
            status: null,
            statusTs: null,
            telemetry: null,
        };
        const drone = { ...current, ...changes };
        drones.set(droneId, drone);
        onChange(drone);
    }

    function onTelemetry(telemetry) {
        update(telemetry.droneId, { telemetry });
    }

    function onDroneStatus(droneId, { status, ts }) {
        if (ingest.status === 'offline' && status === 'online') {
            update(droneId, { status: 'offline', statusTs: ingest.ts });
        } else {
            update(droneId, { status, statusTs: ts });
        }
    }

    function onIngestStatus({ status, ts }) {
        ingest = { status, ts };
        if (status !== 'offline') return;

        for (const drone of drones.values()) {
            if (drone.status !== 'offline') {
                update(drone.droneId, { status: 'offline', statusTs: ts });
            }
        }
    }

    return { onTelemetry, onDroneStatus, onIngestStatus, getAll: () => [...drones.values()] };
}
