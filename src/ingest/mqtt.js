import mqtt from 'mqtt';

export function connectToMqtt(url) {
    const client = mqtt.connect(url, { queueQoSZero: false });

    client.on('connect', () => console.log(`MQTT: connected to ${url}`));
    client.on('close', () => console.error('MQTT: not connected, retrying'));
    client.on('error', (error) => console.error(`MQTT: ${error.message || error.code}`));

    return client;
}

export function publishTelemetry(client, telemetry) {
    client.publish(`drones/${telemetry.droneId}/telemetry`, JSON.stringify(telemetry));
}
