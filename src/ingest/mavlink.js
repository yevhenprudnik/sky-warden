import { MavLinkProtocolV2, common, createMavLinkStream, minimal, send } from 'node-mavlink';

const MESSAGE_TYPES = { ...minimal.REGISTRY, ...common.REGISTRY };

const ANY_SYSTEM = 0;
const AUTOPILOT = 1;

export function readMessages(socket, onMessage) {
    createMavLinkStream(socket).on('data', ({ header, payload, protocol }) => {
        if (header.compid !== AUTOPILOT) return;

        const messageType = MESSAGE_TYPES[header.msgid];

        if (messageType) {
            onMessage(protocol.data(payload, messageType), header.sysid);
        }
    });
}

export function requestMessage(socket, messageType, intervalMs) {
    const command = new common.SetMessageIntervalCommand(ANY_SYSTEM, AUTOPILOT);
    command.messageId = messageType.MSG_ID;
    command.interval = intervalMs * 1000;

    return send(socket, command, new MavLinkProtocolV2());
}
