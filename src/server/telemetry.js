const FLUSH_INTERVAL_MS = 1000;
const MAX_BUFFERED_ROWS = 10_000;

const INSERT_TELEMETRY = `
    INSERT INTO telemetry (
        ts, drone_id, lat, lon, alt_rel_m, ground_speed_ms,
        heading_deg, battery_pct, battery_v, mode, armed
    )
    SELECT
        ts, "droneId", lat, lon, "altRelM", "groundSpeedMs",
        "headingDeg", "batteryPct", "batteryV", mode, armed
    FROM json_to_recordset($1) AS message (
        ts TIMESTAMPTZ, "droneId" INTEGER, lat DOUBLE PRECISION, lon DOUBLE PRECISION,
        "altRelM" REAL, "groundSpeedMs" REAL, "headingDeg" REAL,
        "batteryPct" SMALLINT, "batteryV" REAL, mode TEXT, armed BOOLEAN
    )
`;

export function startTelemetryWriter(pool) {
    let buffer = [];

    async function flush() {
        const batch = buffer;
        buffer = [];

        try {
            if (batch.length > 0) await pool.query(INSERT_TELEMETRY, [JSON.stringify(batch)]);
        } catch (error) {
            buffer = [...batch, ...buffer].slice(-MAX_BUFFERED_ROWS);
            console.error(
                `DB: write failed, ${buffer.length} rows waiting: ${error.message || error.code}`,
            );
        }

        setTimeout(flush, FLUSH_INTERVAL_MS);
    }

    setTimeout(flush, FLUSH_INTERVAL_MS);

    return (telemetry) => buffer.push(telemetry);
}
