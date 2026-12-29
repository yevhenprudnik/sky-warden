import { createServer } from 'node:http';

const HOST = '127.0.0.1';

export function startHttpServer(port, checkHealth) {
    const server = createServer(async (request, response) => {
        if (request.method !== 'GET' || request.url !== '/health') {
            sendJson(response, 404, { error: 'Not found' });
            return;
        }

        const checks = await checkHealth();
        const ok = Object.values(checks).every(Boolean);
        sendJson(response, ok ? 200 : 503, { status: ok ? 'ok' : 'error', ...checks });
    });

    server.listen(port, HOST, () => console.log(`HTTP: listening on http://${HOST}:${port}`));

    return server;
}

function sendJson(response, statusCode, body) {
    response.writeHead(statusCode, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify(body));
}
