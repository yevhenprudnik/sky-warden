import { loadConfig } from './config.js';

const { drones } = loadConfig();

for (const { droneId, host, port } of drones) {
    console.log(`${droneId}: ${host}:${port}`);
}
