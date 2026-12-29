import { loadDrones } from '../storage/drones.js';
import { loadConfig } from './config.js';
import { listenToDrone } from './drone.js';
import { connectToMqtt, publishStatus, publishTelemetry } from './mqtt.js';

const { databaseUrl, mqttUrl } = loadConfig();

const drones = await loadDrones(databaseUrl);
const mqttClient = connectToMqtt(mqttUrl);

for (const drone of drones) {
    listenToDrone(drone, {
        onTelemetry: (telemetry) => publishTelemetry(mqttClient, telemetry),
        onStatus: (status) => publishStatus(mqttClient, drone.droneId, status),
    });
}
