import pg from 'pg';
import { loadConfig } from './config.js';
import { createEventStore } from './event-store.js';
import { trackEvents } from './events.js';
import { subscribe } from './mqtt.js';
import { startTelemetryWriter } from './telemetry.js';

const { databaseUrl, mqttUrl } = loadConfig();

const pool = new pg.Pool({
    connectionString: databaseUrl,
    connectionTimeoutMillis: 5000,
    query_timeout: 5000,
});

pool.on('error', (error) => console.error(`DB: ${error.message}`));

const addTelemetry = startTelemetryWriter(pool);
const events = trackEvents(createEventStore(pool));

subscribe(mqttUrl, {
    onTelemetry: (telemetry) => {
        addTelemetry(telemetry);
        events.onTelemetry(telemetry);
    },
    onDroneStatus: events.onDroneStatus,
    onIngestStatus: events.onIngestStatus,
});
