// Which restore points stay. Pure: it only decides.
export type Point = { name: string; at: number; bytes: number };
export type Rule = { daily: number; weekly: number; monthly: number };
export const RULE: Rule = { daily: 7, weekly: 4, monthly: 3 };

const day = (at: number) => new Date(at).toISOString().slice(0, 10);
const month = (at: number) => day(at).slice(0, 7);
/** Weeks begin on Monday. 1 January 1970 was a Thursday. */
const week = (at: number) => String(Math.floor((at / 86_400_000 + 3) / 7));

/** The newest of each of the last `most` periods that have one. Counted in points, not by the calendar: when copies stop coming, none goes. */
function newest(points: Point[], period: (at: number) => string, most: number): Point[] {
  const seen = new Map<string, Point>();
  for (const p of points) if (!seen.has(period(p.at))) seen.set(period(p.at), p);
  return [...seen.values()].slice(0, most);
}

/** `most`: bytes all may take. Then the oldest go first, never one of the last `floor` days. */
export function keep(all: Point[], most = Infinity, rule = RULE, floor = 3) {
  const points = [...all].sort((a, b) => b.at - a.at);
  const days = newest(points, day, rule.daily);
  const wanted = new Set([...days, ...newest(points, week, rule.weekly), ...newest(points, month, rule.monthly)]);
  const kept = points.filter((p) => wanted.has(p));
  const safe = new Set(days.slice(0, floor));
  let bytes = kept.reduce((sum, p) => sum + p.bytes, 0);
  const early: Point[] = [];
  for (const p of [...kept].reverse()) {
    if (bytes <= most) break;
    if (safe.has(p)) continue;
    early.push(p);
    bytes -= p.bytes;
  }
  const kept_ = kept.filter((p) => !early.includes(p));
  return { keep: kept_, drop: points.filter((p) => !kept_.includes(p)), early, bytes };
}
