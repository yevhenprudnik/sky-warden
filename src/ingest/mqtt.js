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

        for (const [droneId, status] of droneStatuses) {
            sendDroneStatus(client, droneId, status);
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
    droneStatuses.set(droneId, status);

    if (client.connected) {
        sendDroneStatus(client, droneId, status);
    }
}

function sendDroneStatus(client, droneId, status) {
    client.publish(`drones/${droneId}/status`, status, STATUS_OPTIONS);
}
