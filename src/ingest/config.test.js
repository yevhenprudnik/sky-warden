import assert from 'node:assert/strict';
import { it } from 'node:test';
import { loadConfig } from './config.js';

const MQTT_URL = 'mqtt://localhost:1883';

it('parses every drone', () => {
    const DRONES = 'drone-1=127.0.0.1:5760, drone-2=localhost:5770';

    assert.deepEqual(loadConfig({ MQTT_URL, DRONES }), {
        mqttUrl: MQTT_URL,
        drones: [
            { droneId: 'drone-1', host: '127.0.0.1', port: 5760 },
            { droneId: 'drone-2', host: 'localhost', port: 5770 },
        ],
    });
});

it('fails when a variable is missing', () => {
    assert.throws(() => loadConfig({ DRONES: 'drone-1=127.0.0.1:5760' }), /MQTT_URL is not set/);
    assert.throws(() => loadConfig({ MQTT_URL }), /DRONES is not set/);
});

it('fails on an invalid entry', () => {
    assert.throws(
        () => loadConfig({ MQTT_URL, DRONES: 'drone-1=127.0.0.1' }),
        /Invalid DRONES entry: "drone-1=127\.0\.0\.1"/,
    );
});

it('fails on a repeated drone id', () => {
    const DRONES = 'drone-1=127.0.0.1:5760,drone-1=127.0.0.1:5770';

    assert.throws(() => loadConfig({ MQTT_URL, DRONES }), /repeated drone id/);
});
