import { loadConfig } from './config.js';
import { listenToDrone } from './drone.js';
import { connectToMqtt, publishStatus, publishTelemetry } from './mqtt.js';

const { drones, mqttUrl } = loadConfig();
const mqttClient = connectToMqtt(mqttUrl);

for (const drone of drones) {
    listenToDrone(drone, {
        onTelemetry: (telemetry) => publishTelemetry(mqttClient, telemetry),
        onStatus: (status) => publishStatus(mqttClient, drone.droneId, status),
    });
}
