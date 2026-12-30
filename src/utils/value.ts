export function convertString(value: any): string {
  if (!value) return "";
  return String(value);
}

export function convertNumber(value: any): number {
  const n = Number(value);
  return isNaN(n) ? -1 : n;
}

export function convertBoolean(value: any): boolean {
  return Boolean(value);
}