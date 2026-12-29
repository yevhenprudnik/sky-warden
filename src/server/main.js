import pg from 'pg';
import { createEventStore } from '../storage/events.js';
import { startTelemetryWriter } from '../storage/telemetry.js';
import { loadConfig } from './config.js';
import { trackLinkLost } from './domain/link-lost.js';
import { trackLowBattery } from './domain/low-battery.js';
import { subscribe } from './network/mqtt.js';

const { databaseUrl, mqttUrl } = loadConfig();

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

subscribe(mqttUrl, {
    onTelemetry: (telemetry) => {
        addTelemetry(telemetry);
        lowBattery.onTelemetry(telemetry);
    },
    onDroneStatus: linkLost.onDroneStatus,
    onIngestStatus: linkLost.onIngestStatus,
});
