export function toPosition(message) {
    return {
        lat: message.lat / 1e7,
        lon: message.lon / 1e7,
        altRelM: message.relativeAlt / 1000,
    };
}
