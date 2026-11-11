// Backend เก็บ CreatedAt เป็น UTC แต่ DTO ปัจจุบันอาจไม่ใส่ timezone
export function reportCreatedAtUtc(value: string): string {
  const hasTimezone = /(?:z|[+-]\d{2}:\d{2})$/i.test(value);
  return hasTimezone ? value : `${value}Z`;
}
