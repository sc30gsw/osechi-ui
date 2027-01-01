/**
 * Writes `backgroundColor` as `background-color`.
 *
 * @public
 */
export function camelToKebabCase(value: string): string {
  return value.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}
