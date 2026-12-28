import { connect } from 'node:net';
import { common, minimal } from 'node-mavlink';
import { readMessages, requestMessage } from './mavlink.js';
import { toBattery, toPosition, toState } from './telemetry.js';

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
        let online = false;
        let battery = { batteryPct: null, batteryV: null };
        let state = { mode: null, armed: null };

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

        readMessages(socket, (message, sysId) => {
            if (message instanceof Heartbeat) {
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
                state = toState(message);
            }
            if (message instanceof SysStatus) battery = toBattery(message);
            if (message instanceof GlobalPositionInt) {
                if (message.lat === 0 && message.lon === 0) return;
                const ts = new Date().toISOString();
                onTelemetry({ droneId, ts, sysId, ...toPosition(message), ...battery, ...state });
            }
        });
    }

    open();
}

async function requestTelemetry(socket) {
    await requestMessage(socket, SysStatus, TELEMETRY_INTERVAL_MS);
    await requestMessage(socket, GlobalPositionInt, TELEMETRY_INTERVAL_MS);
}
