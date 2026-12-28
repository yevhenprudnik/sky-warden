import { connect } from 'node:net';
import {
    MavLinkPacketParser,
    MavLinkPacketSplitter,
    MavLinkProtocolV2,
    common,
    minimal,
    send,
} from 'node-mavlink';

const REGISTRY = { ...minimal.REGISTRY, ...common.REGISTRY };
const AUTOPILOT_COMPONENT_ID = 1;

export function connectToDrone({ host, port }, onMessage) {
    const socket = connect({ host, port });

    socket
        .pipe(new MavLinkPacketSplitter())
        .pipe(new MavLinkPacketParser())
        .on('data', (packet) => {
            const messageType = REGISTRY[packet.header.msgid];
            if (!messageType) return;
            onMessage(packet.protocol.data(packet.payload, messageType), packet.header.sysid);
        });

    return socket;
}

export function requestMessage(socket, sysId, messageType, intervalMs) {
    const command = new common.SetMessageIntervalCommand(sysId, AUTOPILOT_COMPONENT_ID);
    command.messageId = messageType.MSG_ID;
    command.interval = intervalMs * 1000;

    return send(socket, command, new MavLinkProtocolV2());
}
