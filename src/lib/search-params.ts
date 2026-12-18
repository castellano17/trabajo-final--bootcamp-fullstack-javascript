export function firstValueOf(value: unknown) {
  return Array.isArray(value) ? value[0] : value;
}
