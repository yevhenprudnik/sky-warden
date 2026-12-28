INSERT INTO
    drones (id, name, endpoint)
VALUES
    (1, 'Drone 1', '127.0.0.1:5760'),
    (2, 'Drone 2', '127.0.0.1:5770'),
    (3, 'Drone 3', '127.0.0.1:5780') ON CONFLICT (id) DO
UPDATE
SET
    name = EXCLUDED.name,
    endpoint = EXCLUDED.endpoint;