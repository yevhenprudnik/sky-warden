import mqtt from 'mqtt';

const STATUS_TOPIC = 'ingest/status';
const STATUS_OPTIONS = { qos: 1, retain: true };

const droneStatuses = new Map();

export function connectToMqtt(url) {
    const client = mqtt.connect(url, {
        queueQoSZero: false,
        will: {
            topic: STATUS_TOPIC,
            payload: 'offline',
            ...STATUS_OPTIONS,
        },
    });

    client.on('connect', () => {
        console.log(`MQTT: connected to ${url}`);
        client.publish(STATUS_TOPIC, 'online', STATUS_OPTIONS);

        for (const [droneId, message] of droneStatuses) {
            sendDroneStatus(client, droneId, message);
        }
    });

    client.on('close', () => console.error('MQTT: not connected, retrying'));
    client.on('error', (error) => console.error(`MQTT: ${error.message || error.code}`));

    return client;
}

export function publishTelemetry(client, telemetry) {
    client.publish(`drones/${telemetry.droneId}/telemetry`, JSON.stringify(telemetry));
}

export function publishStatus(client, droneId, status) {
    const message = { status, ts: new Date().toISOString() };
    droneStatuses.set(droneId, message);

    if (client.connected) {
        sendDroneStatus(client, droneId, message);
    }
}

function sendDroneStatus(client, droneId, message) {
    client.publish(`drones/${droneId}/status`, JSON.stringify(message), STATUS_OPTIONS);
}
