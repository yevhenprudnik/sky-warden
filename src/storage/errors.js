/**
 * True if PostgreSQL refused the data itself, so a retry cannot help.
 * Class 22 is invalid data, class 23 is a broken constraint.
 */
export function isRejected(error) {
    return /^2[23]/.test(error.code);
}
