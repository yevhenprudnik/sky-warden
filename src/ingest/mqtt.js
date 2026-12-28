import mqtt from 'mqtt';

const STATUS_TOPIC = 'ingest/status';
const STATUS_OPTIONS = { qos: 1, retain: true };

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
    });

    client.on('close', () => console.error('MQTT: not connected, retrying'));
    client.on('error', (error) => console.error(`MQTT: ${error.message || error.code}`));

    return client;
}

export function publishTelemetry(client, telemetry) {
    client.publish(`drones/${telemetry.droneId}/telemetry`, JSON.stringify(telemetry));
}

export function publishStatus(client, droneId, status) {
    client.publish(`drones/${droneId}/status`, status, STATUS_OPTIONS);
}
