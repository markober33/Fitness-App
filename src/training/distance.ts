// This accumulator lives only in the active tracker. Never attach it to a saved session.
export type Fix = { latitude: number; longitude: number; accuracy: number | null; time: number };
export type Tracker = { anchor?: Fix; meters: number };

export function distance(a: Fix, b: Fix) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.latitude - a.latitude) * rad) / 2) ** 2 +
    Math.cos(a.latitude * rad) *
      Math.cos(b.latitude * rad) *
      Math.sin(((b.longitude - a.longitude) * rad) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(Math.min(1, h)));
}

export function observe(track: Tracker, fix: Fix): Tracker {
  const { latitude, longitude, accuracy, time } = fix;
  if (
    !Number.isFinite(time) ||
    !(Math.abs(latitude) <= 90) ||
    !(Math.abs(longitude) <= 180) ||
    accuracy === null ||
    !(accuracy >= 0 && accuracy <= 35)
  )
    return track;
  const { anchor, meters } = track;
  if (!anchor || time - anchor.time > 90000) return { anchor: fix, meters };
  if (time <= anchor.time) return track;
  const length = distance(anchor, fix);
  const noise = Math.max(3, accuracy / 2, (anchor.accuracy ?? 0) / 2);
  const speed = length / ((time - anchor.time) / 1000);
  if (length < noise || speed > 35) return track;
  return { anchor: fix, meters: meters + length };
}
