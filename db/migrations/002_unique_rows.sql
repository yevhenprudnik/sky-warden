DELETE FROM telemetry AS copy USING telemetry AS original
WHERE
    copy.drone_id = original.drone_id
    AND copy.ts = original.ts
    AND copy.ctid > original.ctid;

DELETE FROM events AS copy USING events AS original
WHERE
    copy.drone_id = original.drone_id
    AND copy.type = original.type
    AND copy.started_at = original.started_at
    AND copy.id > original.id;

DROP INDEX telemetry_drone_id_ts_idx;

CREATE UNIQUE INDEX telemetry_drone_id_ts_key ON telemetry (drone_id, ts DESC);

CREATE UNIQUE INDEX events_open_key ON events (drone_id, type)
WHERE
    ended_at IS NULL;
