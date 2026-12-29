import { isRejected } from './errors.js';

const RETRY_DELAY_MS = 1000;

const START_EVENT = `
    INSERT INTO events (drone_id, type, started_at, details)
    SELECT id, $2, $3, $4
    FROM drones
    WHERE $1::integer IS NULL OR id = $1::integer
    ON CONFLICT (drone_id, type) WHERE ended_at IS NULL DO NOTHING
`;

const END_EVENT = `
    UPDATE events
    SET ended_at = CASE WHEN $3::timestamptz >= started_at THEN $3::timestamptz ELSE now() END
    WHERE drone_id = $1 AND type = $2 AND ended_at IS NULL
`;

export function createEventStore(pool) {
    const queue = [];
    let writing = false;

    async function write(sql, values) {
        queue.push([sql, values]);
        if (writing) return;
        writing = true;

        while (queue.length > 0) {
            try {
                await pool.query(...queue[0]);
                queue.shift();
            } catch (error) {
                if (isRejected(error)) {
                    console.error(`DB: dropped an event: ${error.message}`);
                    queue.shift();
                    continue;
                }
                console.error(
                    `DB: event write failed, ${queue.length} waiting: ${error.message || error.code}`,
                );
                await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
            }
        }
        writing = false;
    }

    return {
        start: (droneId, type, ts, details) =>
            write(START_EVENT, [droneId, type, ts, JSON.stringify(details)]),
        startForAll: (type, ts, details) =>
            write(START_EVENT, [null, type, ts, JSON.stringify(details)]),
        end: (droneId, type, ts) => write(END_EVENT, [droneId, type, ts]),
    };
}
