import { connect } from 'node:net';
import { common, minimal } from 'node-mavlink';
import { readMessages, requestMessage } from './mavlink.js';
import { createTelemetryBuilder } from './telemetry.js';

const { Heartbeat } = minimal;
const { GlobalPositionInt, SysStatus } = common;

const TELEMETRY_INTERVAL_MS = 1000;
const HEARTBEAT_TIMEOUT_MS = 5000;
const MIN_RETRY_DELAY_MS = 1000;
const MAX_RETRY_DELAY_MS = 30_000;

export function listenToDrone({ droneId, host, port }, { onTelemetry, onStatus }) {
    let retryDelayMs = MIN_RETRY_DELAY_MS;
    let lastStatus = null;

    function setStatus(status) {
        if (status === lastStatus) return;
        lastStatus = status;
        onStatus(status);
    }

    function open() {
        const socket = connect({ host, port });
        const telemetryBuilder = createTelemetryBuilder();
        let online = false;

        const heartbeatTimer = setTimeout(() => {
            socket.destroy(new Error(`no heartbeat for ${HEARTBEAT_TIMEOUT_MS / 1000} s`));
        }, HEARTBEAT_TIMEOUT_MS);

        socket.on('error', (error) =>
            console.error(`drone ${droneId}: ${error.message || error.code}`),
        );

        socket.on('close', () => {
            clearTimeout(heartbeatTimer);
            const reason = online ? 'connection lost' : 'cannot connect';
            console.error(`drone ${droneId}: ${reason}, retrying in ${retryDelayMs / 1000} s`);
            setStatus('offline');
            setTimeout(open, retryDelayMs);
            retryDelayMs = Math.min(retryDelayMs * 2, MAX_RETRY_DELAY_MS);
        });

        function onHeartbeat() {
            if (!online) {
                console.log(`drone ${droneId}: connected`);
                setStatus('online');
                requestTelemetry(socket).catch((error) =>
                    console.error(`drone ${droneId}: ${error.message}`),
                );
            }

            online = true;
            retryDelayMs = MIN_RETRY_DELAY_MS;
            heartbeatTimer.refresh();
        }

        readMessages(socket, (message, sysId) => {
            if (message instanceof Heartbeat) onHeartbeat();

            const telemetry = telemetryBuilder.update(message);
            if (telemetry) {
                onTelemetry({ droneId, ts: new Date().toISOString(), sysId, ...telemetry });
            }
        });
    }

    open();
}

async function requestTelemetry(socket) {
    await requestMessage(socket, SysStatus, TELEMETRY_INTERVAL_MS);
    await requestMessage(socket, GlobalPositionInt, TELEMETRY_INTERVAL_MS);
}
