import { useEffect, useState } from "react";
import { classStatus, formatLeft, LESSONS, PERIODS } from "@/lib/schedule";

export function ClassTimer() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  if (!now) return <div className="h-40 rounded-3xl bg-card shadow-soft" />;
  const { current, next } = classStatus(now);
  const pct = current ? ((now.getTime() - current.start.getTime()) / (current.end.getTime() - current.start.getTime())) * 100 : 0;
  return (
    <div className="relative overflow-hidden rounded-3xl bg-card p-5 shadow-glow animate-in fade-in zoom-in-95 duration-500">
      {current ? (
        <>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
            <span className="size-2 animate-pulse rounded-full bg-destructive" /> In class now
          </p>
          <p className="font-display mt-1 text-xl font-bold">{current.code} <span className="text-sm font-medium text-muted-foreground">· {current.type} · {current.room}</span></p>
          <p className="font-display mt-2 text-4xl font-bold tabular-nums text-gradient">{formatLeft(current.end.getTime() - now.getTime())}</p>
          <p className="text-xs text-muted-foreground">left until {PERIODS[current.period - 1]![1]}</p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-gradient-hero transition-all duration-1000" style={{ width: `${pct}%` }} /></div>
          {next && <p className="mt-3 text-xs text-muted-foreground">Next: {next.code} at {PERIODS[next.period - 1]![0]}</p>}
        </>
      ) : next ? (
        <>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Next class in</p>
          <p className="font-display mt-1 text-4xl font-bold tabular-nums text-gradient">{formatLeft(next.start.getTime() - now.getTime())}</p>
          <p className="font-display mt-2 text-lg font-bold">{next.code} <span className="text-sm font-medium text-muted-foreground">· {next.type} · {next.room}</span></p>
          <p className="text-xs text-muted-foreground">{next.start.toLocaleDateString(undefined, { weekday: "long" })} {PERIODS[next.period - 1]![0]}–{PERIODS[next.period - 1]![1]} · period {next.period}</p>
        </>
      ) : <p className="text-sm text-muted-foreground">No classes</p>}
    </div>
  );
}

export function DayClasses({ day }: { day: number }) {
  const list = LESSONS.filter((l) => l.day === day).sort((a, b) => a.period - b.period);
  if (!list.length) return <p className="mt-3 rounded-2xl bg-card/60 px-4 py-3 text-sm text-muted-foreground">No classes this day 🎉</p>;
  return (
    <div className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1">
      {list.map((l, i) => (
        <div key={i} style={{ animationDelay: `${i * 60}ms` }} className="shrink-0 rounded-2xl border-l-4 border-primary bg-card px-4 py-2.5 shadow-soft animate-in fade-in slide-in-from-right-2 fill-mode-both">
          <p className="text-sm font-bold">{l.code} <span className="font-normal text-muted-foreground">{l.type}</span></p>
          <p className="font-mono text-xs text-muted-foreground">{PERIODS[l.period - 1]!.join("–")} · {l.room}</p>
        </div>
      ))}
    </div>
  );
}
