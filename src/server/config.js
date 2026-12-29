export function loadConfig(env = process.env) {
    if (!env.MQTT_URL) throw new Error('MQTT_URL is not set');
    if (!env.DATABASE_URL) throw new Error('DATABASE_URL is not set');
    if (!env.SERVER_PORT) throw new Error('SERVER_PORT is not set');

    return {
        mqttUrl: env.MQTT_URL,
        databaseUrl: env.DATABASE_URL,
        port: Number(env.SERVER_PORT),
    };
}
