import { common, minimal } from 'node-mavlink';
import { loadConfig } from './config.js';
import { connectToDrone, requestMessage } from './mavlink.js';
import { toBattery, toPosition, toState } from './telemetry.js';

const TELEMETRY_INTERVAL_MS = 1000;

function listen({ droneId, host, port }) {
    let telemetryRequested = false;
    let battery = { batteryPct: null, batteryV: null };
    let state = { mode: null, armed: null };

    const socket = connectToDrone({ host, port }, (message, sysId) => {
        const ts = new Date().toISOString();

        if (message instanceof minimal.Heartbeat && !telemetryRequested) {
            telemetryRequested = true;

            for (const messageType of [common.GlobalPositionInt, common.SysStatus]) {
                requestMessage(socket, sysId, messageType, TELEMETRY_INTERVAL_MS).catch((error) =>
                    console.error(`${droneId}: request failed: ${error.message}`),
                );
            }
        }

        if (message instanceof minimal.Heartbeat) {
            state = toState(message);
        }

        if (message instanceof common.SysStatus) {
            battery = toBattery(message);
        }

        if (message instanceof common.GlobalPositionInt) {
            console.log({ ts, droneId, sysId, ...toPosition(message), ...battery, ...state });
        }
    });

    socket.on('error', (error) => console.error(`${droneId}: ${error.message}`));
}

const { drones } = loadConfig();
drones.forEach(listen);
