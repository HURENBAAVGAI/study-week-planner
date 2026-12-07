// Class periods (пар) and weekly lessons. day: 0 = Monday.
export const PERIODS: [string, string][] = [
  ["08:00", "09:30"], ["09:40", "11:10"], ["11:20", "12:50"], ["13:20", "14:50"],
  ["15:00", "16:30"], ["16:40", "18:10"], ["18:20", "19:50"], ["20:00", "21:30"],
];
export type Lesson = { day: number; period: number; code: string; type: string; room: string };
export const LESSONS: Lesson[] = [
  { day: 0, period: 1, code: "F.ITM204", type: "Lecture", room: "VI-229" },
  { day: 0, period: 5, code: "S.ESM201", type: "Practice", room: "VI-204" },
  { day: 1, period: 3, code: "S.ESM201", type: "Practice", room: "VI-204" },
  { day: 1, period: 5, code: "S.MLM101", type: "Seminar", room: "VI-114" },
  { day: 2, period: 2, code: "F.ITM203", type: "Lecture", room: "VI-402" },
  { day: 2, period: 4, code: "F.ITM204", type: "Lab", room: "VI-316" },
  { day: 2, period: 6, code: "F.ITM203", type: "Lab", room: "VI-316" },
  { day: 3, period: 1, code: "S.MLM101", type: "Lecture", room: "VI-402" },
  { day: 3, period: 3, code: "S.ESM201", type: "Practice", room: "VI-204" },
  { day: 3, period: 5, code: "F.ITM202", type: "Lecture", room: "VI-229" },
  { day: 3, period: 7, code: "F.ITM202", type: "Lab", room: "VI-307" },
  { day: 4, period: 3, code: "F.CSM203", type: "Lecture", room: "VI-229" },
  { day: 4, period: 6, code: "F.CSM203", type: "Lab", room: "VI-404" },
];

const at = (base: Date, dayOffset: number, hm: string) => {
  const [h, m] = hm.split(":").map(Number);
  const d = new Date(base); d.setDate(d.getDate() + dayOffset); d.setHours(h ?? 0, m ?? 0, 0, 0); return d;
};

/** Current class (if any) and the next class after `now`. */
export function classStatus(now: Date) {
  const today = (now.getDay() + 6) % 7;
  const monday = new Date(now); monday.setDate(now.getDate() - today);
  const all = [-1, 0, 1].flatMap((w) => LESSONS.map((l) => {
    const [s, e] = PERIODS[l.period - 1]!;
    return { ...l, start: at(monday, w * 7 + l.day, s), end: at(monday, w * 7 + l.day, e) };
  })).sort((a, b) => a.start.getTime() - b.start.getTime());
  const current = all.find((c) => c.start <= now && now < c.end) ?? null;
  const next = all.find((c) => c.start > now) ?? null;
  return { current, next };
}

export function formatLeft(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const p = (n: number) => String(n).padStart(2, "0");
  return (d ? `${d}d ` : "") + `${p(h)}:${p(m)}:${p(sec)}`;
}
