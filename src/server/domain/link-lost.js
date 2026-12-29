export function trackLinkLost(events) {
    const waitingStatuses = new Map();
    let ingestStatus = null;

    function onDroneStatus(droneId, { status, ts }) {
        if (ingestStatus === 'offline') return;

        if (ingestStatus === null) {
            waitingStatuses.set(droneId, { status, ts });
        } else if (status === 'online') {
            events.end(droneId, 'LINK_LOST', ts);
        } else {
            events.start(droneId, 'LINK_LOST', ts, { source: 'drone' });
        }
    }

    function onIngestStatus({ status, ts }) {
        ingestStatus = status;

        if (status === 'offline') {
            events.startForAll('LINK_LOST', ts, { source: 'ingest' });
        } else {
            for (const [droneId, droneStatus] of waitingStatuses) {
                onDroneStatus(droneId, droneStatus);
            }
        }
        waitingStatuses.clear();
    }

    return { onDroneStatus, onIngestStatus };
}
