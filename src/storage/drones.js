import pg from 'pg';

export async function loadDrones(databaseUrl) {
    const client = new pg.Client({ connectionString: databaseUrl });
    await client.connect();

    try {
        const { rows } = await client.query('SELECT id, endpoint FROM drones ORDER BY id');
        if (rows.length === 0) throw new Error('The drones table is empty');

        return rows.map(({ id, endpoint }) => {
            const [host, port] = endpoint.split(':');
            return { droneId: id, host, port: Number(port) };
        });
    } finally {
        await client.end();
    }
}
