import pg from 'pg';
import { loadConfig } from './config.js';
import { subscribeToTelemetry } from './mqtt.js';
import { startTelemetryWriter } from './telemetry.js';

const { databaseUrl, mqttUrl } = loadConfig();

const pool = new pg.Pool({
    connectionString: databaseUrl,
    connectionTimeoutMillis: 5000,
    query_timeout: 5000,
});

pool.on('error', (error) => console.error(`DB: ${error.message}`));

const addTelemetry = startTelemetryWriter(pool);
subscribeToTelemetry(mqttUrl, addTelemetry);
