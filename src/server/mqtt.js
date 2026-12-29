import mqtt from 'mqtt';

const TOPICS = {
    'ingest/status': { qos: 1 },
    'drones/+/status': { qos: 1 },
    'drones/+/telemetry': { qos: 0 },
};
const NUMBER_OR_NULL_FIELDS = ['altRelM', 'groundSpeedMs', 'headingDeg', 'batteryV'];
const MAX_DRONE_ID = 2_147_483_647; // PostgreSQL INTEGER

export function subscribe(url, { onTelemetry, onDroneStatus, onIngestStatus }) {
    const client = mqtt.connect(url, { resubscribe: false });

    client.on('connect', () => {
        console.log(`MQTT: connected to ${url}`);
        client.subscribe(TOPICS, (error) => {
            if (error) console.error(`MQTT: cannot subscribe: ${error.message}`);
        });
    });
    client.on('close', () => console.error('MQTT: not connected, retrying'));
    client.on('error', (error) => console.error(`MQTT: ${error.message || error.code}`));

    client.on('message', (topic, payload) => {
        if (!handleMessage(topic, payload.toString())) {
            console.error(`MQTT: skipped an invalid message on ${topic}`);
        }
    });

    function handleMessage(topic, text) {
        if (topic === 'ingest/status') {
            if (!isStatus(text)) return false;
            onIngestStatus(text);
            return true;
        }

        const data = parseJson(text);
        const [, id, kind] = topic.split('/');

        if (kind === 'status') {
            const droneId = Number(id);
            if (!isDroneId(droneId) || !isStatus(data?.status) || !isTimestamp(data.ts))
                return false;
            onDroneStatus(droneId, data);
            return true;
        }

        if (!isTelemetry(data)) return false;
        onTelemetry(data);
        return true;
    }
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
        typeof data.armed === 'boolean'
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
