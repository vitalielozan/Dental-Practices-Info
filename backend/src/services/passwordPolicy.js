export function validNewPassword(value) {
  return typeof value === 'string' && value.length >= 8 && Buffer.byteLength(value) <= 72;
}
