export function loadConfig(env = process.env) {
    if (!env.MQTT_URL) throw new Error('MQTT_URL is not set');
    if (!env.DRONES) throw new Error('DRONES is not set');

    // drone-1=127.0.0.1:5760,drone-2=127.0.0.1:5770
    const drones = env.DRONES.split(',').map((entry) => {
        const match = /^([a-z0-9-]+)=([^:]+):(\d+)$/.exec(entry.trim());
        if (!match) throw new Error(`Invalid DRONES entry: "${entry}"`);
        const [, droneId, host, port] = match;
        return { droneId, host, port: Number(port) };
    });

    if (new Set(drones.map((drone) => drone.droneId)).size !== drones.length) {
        throw new Error('DRONES has a repeated drone id');
    }

    return { mqttUrl: env.MQTT_URL, drones };
}
