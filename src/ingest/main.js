import { common, minimal } from 'node-mavlink';
import { loadConfig } from './config.js';
import { connectToDrone, requestMessage } from './mavlink.js';
import { toPosition } from './telemetry.js';

const POSITION_INTERVAL_MS = 1000;

function listen({ droneId, host, port }) {
    let positionRequested = false;

    const socket = connectToDrone({ host, port }, (message, sysId) => {
        if (message instanceof minimal.Heartbeat && !positionRequested) {
            positionRequested = true;
            requestMessage(socket, sysId, common.GlobalPositionInt, POSITION_INTERVAL_MS).catch(
                (error) => console.error(`${droneId}: request failed: ${error.message}`),
            );
        }

        if (message instanceof common.GlobalPositionInt) {
            console.log({ droneId, sysId, ...toPosition(message) });
        }
    });

    socket.on('error', (error) => console.error(`${droneId}: ${error.message}`));
}

const { drones } = loadConfig();
drones.forEach(listen);
