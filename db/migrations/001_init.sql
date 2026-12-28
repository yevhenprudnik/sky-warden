CREATE TABLE
    drones (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        endpoint TEXT NOT NULL
    );

CREATE TABLE
    telemetry (
        ts TIMESTAMPTZ NOT NULL,
        drone_id INTEGER NOT NULL,
        lat DOUBLE PRECISION NOT NULL,
        lon DOUBLE PRECISION NOT NULL,
        alt_rel_m REAL,
        ground_speed_ms REAL,
        heading_deg REAL,
        battery_pct SMALLINT,
        battery_v REAL,
        mode TEXT,
        armed BOOLEAN
    )
WITH
    (tsdb.hypertable, tsdb.partition_column = 'ts');

CREATE INDEX ON telemetry (drone_id, ts DESC);

CREATE TABLE
    events (
        id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        drone_id INTEGER NOT NULL REFERENCES drones (id),
        type TEXT NOT NULL CHECK (type IN ('LINK_LOST', 'LOW_BATTERY')),
        started_at TIMESTAMPTZ NOT NULL,
        ended_at TIMESTAMPTZ,
        details JSONB
    );