const NUMBER_OR_NULL_FIELDS = ['altRelM', 'groundSpeedMs', 'headingDeg', 'batteryV'];
const MAX_DRONE_ID = 2_147_483_647;

export function parseMessage(topic, text) {
    if (topic === 'ingest/status') return parseIngestStatus(text);

    const data = parseJson(text);
    const [, id, kind] = topic.split('/');

    return kind === 'status' ? parseDroneStatus(Number(id), data) : parseTelemetry(data);
}

function parseIngestStatus(text) {
    return isStatus(text) ? { kind: 'ingestStatus', status: text } : null;
}

function parseDroneStatus(droneId, data) {
    if (!isDroneId(droneId) || !isStatus(data?.status) || !isTimestamp(data.ts)) return null;

    return { kind: 'droneStatus', droneId, status: data.status, ts: data.ts };
}

function parseTelemetry(data) {
    return isTelemetry(data) ? { kind: 'telemetry', telemetry: data } : null;
}

function parseJson(text) {
    try {
        return JSON.parse(text);
    } catch {
        return null;
    }
}

function isTelemetry(data) {
    return (
        isDroneId(data?.droneId) &&
        isTimestamp(data.ts) &&
        Number.isFinite(data.lat) &&
        Number.isFinite(data.lon) &&
        NUMBER_OR_NULL_FIELDS.every((name) => data[name] === null || Number.isFinite(data[name])) &&
        (data.batteryPct === null || isPercent(data.batteryPct)) &&
        (data.mode === null || typeof data.mode === 'string') &&
        (data.armed === null || typeof data.armed === 'boolean')
    );
}

function isDroneId(value) {
    return Number.isInteger(value) && value > 0 && value <= MAX_DRONE_ID;
}

function isStatus(value) {
    return value === 'online' || value === 'offline';
}

function isTimestamp(value) {
    const time = Date.parse(value);
    return !Number.isNaN(time) && new Date(time).toISOString() === value;
}

function isPercent(value) {
    return Number.isInteger(value) && value >= 0 && value <= 100;
}
