export function trackLinkLost(events) {
    const waitingStatuses = [];
    let ingestStatus = null;

    function onDroneStatus(droneId, { status, ts }) {
        if (ingestStatus === 'offline') return;

        if (ingestStatus === null) {
            waitingStatuses.push({ droneId, status, ts });
        } else {
            recordStatus(droneId, status, ts);
        }
    }

    function onIngestStatus({ status, ts }) {
        ingestStatus = status;

        for (const waiting of waitingStatuses.splice(0)) {
            recordStatus(waiting.droneId, waiting.status, waiting.ts);
        }
        if (status === 'offline') events.startForAll('LINK_LOST', ts, { source: 'ingest' });
    }

    function recordStatus(droneId, status, ts) {
        if (status === 'online') {
            events.end(droneId, 'LINK_LOST', ts);
        } else {
            events.start(droneId, 'LINK_LOST', ts, { source: 'drone' });
        }
    }

    return { onDroneStatus, onIngestStatus };
}
