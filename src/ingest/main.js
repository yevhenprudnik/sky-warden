import { loadConfig } from './config.js';
import { listenToDrone } from './drone.js';
import { connectToMqtt, publishTelemetry } from './mqtt.js';

const { drones, mqttUrl } = loadConfig();
const mqttClient = connectToMqtt(mqttUrl);

for (const drone of drones) {
    listenToDrone(drone, (telemetry) => publishTelemetry(mqttClient, telemetry));
}
