import pg from 'pg';
import { createEventStore } from '../storage/events.js';
import { isDatabaseAvailable } from '../storage/health.js';
import { startTelemetryWriter } from '../storage/telemetry.js';
import { loadConfig } from './config.js';
import { trackDroneStates } from './domain/drone-states.js';
import { trackLinkLost } from './domain/link-lost.js';
import { trackLowBattery } from './domain/low-battery.js';
import { startHttpServer } from './network/http.js';
import { subscribe } from './network/mqtt.js';
import { startWebSocket } from './network/websocket.js';

const { databaseUrl, mqttUrl, port } = loadConfig();

const pool = new pg.Pool({
    connectionString: databaseUrl,
    connectionTimeoutMillis: 5000,
    query_timeout: 5000,
});

pool.on('error', (error) => console.error(`DB: ${error.message}`));

const addTelemetry = startTelemetryWriter(pool);
const events = createEventStore(pool);
const lowBattery = trackLowBattery(events);
const linkLost = trackLinkLost(events);
const droneStates = trackDroneStates((drone) => broadcastDrone(drone));

const mqttClient = subscribe(mqttUrl, {
    onTelemetry: (telemetry) => {
        addTelemetry(telemetry);
        lowBattery.onTelemetry(telemetry);
        droneStates.onTelemetry(telemetry);
    },
    onDroneStatus: (droneId, status) => {
        linkLost.onDroneStatus(droneId, status);
        droneStates.onDroneStatus(droneId, status);
    },
    onIngestStatus: (status) => {
        linkLost.onIngestStatus(status);
        droneStates.onIngestStatus(status);
    },
});

const httpServer = startHttpServer(port, async () => ({
    mqtt: mqttClient.connected,
    database: await isDatabaseAvailable(pool),
}));
const broadcastDrone = startWebSocket(httpServer, droneStates.getAll);
