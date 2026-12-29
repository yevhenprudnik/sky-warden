import mqtt from 'mqtt';

const TELEMETRY_TOPIC = 'drones/+/telemetry';
const NUMBER_OR_NULL_FIELDS = ['altRelM', 'groundSpeedMs', 'headingDeg', 'batteryV'];

export function subscribeToTelemetry(url, onTelemetry) {
    const client = mqtt.connect(url, { resubscribe: false });

    client.on('connect', () => {
        console.log(`MQTT: connected to ${url}`);
        client.subscribe(TELEMETRY_TOPIC, (error) => {
            if (error) console.error(`MQTT: cannot subscribe: ${error.message}`);
        });
    });
    client.on('close', () => console.error('MQTT: not connected, retrying'));
    client.on('error', (error) => console.error(`MQTT: ${error.message || error.code}`));

    client.on('message', (topic, payload) => {
        const telemetry = parseTelemetry(payload);
        if (telemetry) {
            onTelemetry(telemetry);
        } else {
            console.error(`MQTT: skipped an invalid message on ${topic}`);
        }
    });
}

function parseTelemetry(payload) {
    let data;
    try {
        data = JSON.parse(payload);
    } catch {
        return null;
    }

    const valid =
        Number.isInteger(data?.droneId) &&
        !Number.isNaN(Date.parse(data.ts)) &&
        Number.isFinite(data.lat) &&
        Number.isFinite(data.lon) &&
        NUMBER_OR_NULL_FIELDS.every((name) => data[name] === null || Number.isFinite(data[name])) &&
        (data.batteryPct === null || isPercent(data.batteryPct)) &&
        (data.mode === null || typeof data.mode === 'string') &&
        typeof data.armed === 'boolean';

    return valid ? data : null;
}

function isPercent(value) {
    return Number.isInteger(value) && value >= 0 && value <= 100;
}
