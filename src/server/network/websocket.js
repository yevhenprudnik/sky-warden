import { WebSocket, WebSocketServer } from 'ws';

export function startWebSocket(server, getDrones) {
    const webSocketServer = new WebSocketServer({ server, path: '/ws' });

    webSocketServer.on('connection', (client) => {
        client.on('error', (error) => console.error(`WebSocket: ${error.message}`));
        client.send(JSON.stringify({ type: 'snapshot', drones: getDrones() }));
    });

    return (drone) => {
        const message = JSON.stringify({ type: 'drone', drone });

        for (const client of webSocketServer.clients) {
            if (client.readyState === WebSocket.OPEN) client.send(message);
        }
    };
}
