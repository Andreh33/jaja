/** A single inclusive byte range. Reject mixed ranges, negative or oversized starts. */
export function requestedBytes(header: string | null, size: number) {
  if (!Number.isSafeInteger(size) || size <= 0) return null;
  if (header === null) return { start: 0, end: size - 1, status: 200 };
  const parts = /^bytes=(\d*)-(\d*)$/i.exec(header.trim());
  if (!parts || (!parts[1] && !parts[2])) return null;
  const first = Number(parts[1]);
  const last = Number(parts[2]);
  if (!Number.isSafeInteger(first) || !Number.isSafeInteger(last)) return null;
  const start = parts[1] ? first : Math.max(0, size - last);
  const end = parts[1] && parts[2] ? Math.min(last, size - 1) : size - 1;
  return start <= end ? { start, end, status: 206 } : null;
}
