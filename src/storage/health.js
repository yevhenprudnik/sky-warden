export async function isDatabaseAvailable(pool) {
    try {
        await pool.query('SELECT 1');
        return true;
    } catch (error) {
        console.error(`DB: health check failed: ${error.message || error.code}`);
        return false;
    }
}
