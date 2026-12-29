import mqtt from 'mqtt';
import { parseMessage } from './messages.js';

const CLIENT_ID = 'sky-warden-server';

const TOPICS = {
    'ingest/status': { qos: 0 },
    'drones/+/status': { qos: 1 },
    'drones/+/telemetry': { qos: 0 },
};

export function subscribe(url, { onTelemetry, onDroneStatus, onIngestStatus }) {
    const client = mqtt.connect(url, { clientId: CLIENT_ID, clean: false, resubscribe: false });

    client.on('connect', () => {
        console.log(`MQTT: connected to ${url}`);
        client.subscribe(TOPICS, (error) => {
            if (error) console.error(`MQTT: cannot subscribe: ${error.message}`);
        });
    });
    client.on('close', () => console.error('MQTT: not connected, retrying'));
    client.on('error', (error) => console.error(`MQTT: ${error.message || error.code}`));

    client.on('message', (topic, payload) => {
        const message = parseMessage(topic, payload.toString());

        switch (message?.kind) {
            case 'telemetry':
                onTelemetry(message.telemetry);
                break;
            case 'droneStatus':
                onDroneStatus(message.droneId, { status: message.status, ts: message.ts });
                break;
            case 'ingestStatus':
                onIngestStatus({ status: message.status, ts: new Date().toISOString() });
                break;
            default:
                console.error(`MQTT: skipped an invalid message on ${topic}`);
        }
    });

    return client;
}
