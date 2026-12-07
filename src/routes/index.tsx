import { createFileRoute } from "@tanstack/react-router";
import { ClassTimer, DayClasses } from "@/components/ClassTimer";
import { useEffect, useMemo, useState } from "react";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Study Week — Planner & Reminders" }, { name: "description", content: "Weekly hourly study planner with assignment reminders." }] }),
  component: Index,
});

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const TOTAL_WEEKS = 17;
const SEMESTER_START = new Date(2026, 7, 31); // Monday of week 1
const weekOf = (d: Date) => Math.min(TOTAL_WEEKS, Math.max(1, Math.floor((d.getTime() - SEMESTER_START.getTime()) / (7 * 86400000)) + 1));
const weekStart = (w: number) => new Date(SEMESTER_START.getTime() + (w - 1) * 7 * 86400000);
const HOURS = Array.from({ length: 16 }, (_, i) => i + 7);
type Plan = Record<string, string>;
type Assignment = { id: string; title: string; due: string; done: boolean };

function useStored<T>(key: string, init: T) {
  const [v, setV] = useState<T>(init);
  const [ready, setReady] = useState(false);
  useEffect(() => { const s = localStorage.getItem(key); if (s) setV(JSON.parse(s)); setReady(true); }, [key]);
  useEffect(() => { if (ready) localStorage.setItem(key, JSON.stringify(v)); }, [key, v, ready]);
  return [v, setV] as const;
}

function Index() {
  const [plan, setPlan] = useStored<Plan>("study-plan", {});
  const [items, setItems] = useStored<Assignment[]>("study-assignments", []);
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const [now, setNow] = useState<Date | null>(null);
  const [day, setDay] = useState(0);
  const [week, setWeek] = useState(15);
  const curWeek = now ? weekOf(now) : 15;
  const [dark, setDark] = useStored<boolean>("study-dark", false);
  useEffect(() => { document.documentElement.classList.toggle("dark", dark); }, [dark]);
  const [tab, setTab] = useState<"week" | "tasks">("week");

  useEffect(() => { const d = new Date(); setNow(d); setDay((d.getDay() + 6) % 7); setWeek(weekOf(d)); const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []);

  useEffect(() => {
    const old = Object.keys(plan).filter((k) => k.split("-").length === 2);
    if (old.length) { const n: Plan = {}; for (const [k, v] of Object.entries(plan)) n[k.split("-").length === 2 ? `15-${k}` : k] = v; setPlan(n); }
  }, [plan, setPlan]);

  const today = now ? (now.getDay() + 6) % 7 : -1;
  const hour = now?.getHours() ?? -1;

  const alerts = useMemo(() => {
    if (!now) return [];
    const list: { text: string; tone: "now" | "soon" | "late" }[] = [];
    const task = plan[`${curWeek}-${today}-${hour}`];
    if (task) list.push({ text: `Right now: ${task}`, tone: "now" });
    items.forEach((a) => {
      if (a.done) return;
      const diff = new Date(a.due).getTime() - now.getTime();
      if (diff < 0) list.push({ text: `"${a.title}" is overdue`, tone: "late" });
      else if (diff < 86400000) list.push({ text: `"${a.title}" due in ${Math.ceil(diff / 3600000)}h`, tone: "soon" });
    });
    return list;
  }, [now, items, plan, today, hour]);

  const notify = () => {
    if (!("Notification" in window)) return;
    Notification.requestPermission().then((p) => { if (p === "granted") alerts.forEach((a) => new Notification("Study reminder", { body: a.text })); });
  };

  const sorted = useMemo(() => [...items].sort((a, b) => a.due.localeCompare(b.due)), [items]);
  const pending = items.filter((a) => !a.done).length;
  const filled = HOURS.filter((h) => plan[`${week}-${day}-${h}`]).length;

  return (
    <div className="min-h-screen bg-background pb-24 text-foreground lg:pb-10">
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="blob absolute -left-24 -top-24 size-80 rounded-full bg-primary/30 blur-3xl" />
        <div className="blob absolute -right-20 top-1/3 size-72 rounded-full bg-accent/40 blur-3xl [animation-delay:-6s]" />
      </div>

      <header className="mx-auto max-w-6xl px-5 pt-8 animate-in fade-in slide-in-from-top-4 duration-700">
        <p className="text-sm font-medium text-muted-foreground">{now ? now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" }) : "\u00a0"}</p>
        <button onClick={() => setDark(!dark)} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
          className="float-right grid size-11 place-items-center rounded-full bg-card text-xl shadow-soft transition-transform duration-500 active:scale-90"
          style={{ transform: `rotate(${dark ? 360 : 0}deg)` }}>{dark ? "☀️" : "🌙"}</button>
        <h1 className="font-display mt-1 text-4xl font-bold tracking-tight sm:text-5xl">
          Study <span className="text-gradient">Week</span>
        </h1>
        <div className="mt-4"><ClassTimer /></div>
        <div className="mt-4 rounded-2xl bg-card p-4 shadow-soft">
          <div className="flex items-center justify-between gap-2">
            <button aria-label="Previous week" disabled={week <= 1} onClick={() => setWeek(week - 1)} className="size-9 rounded-full bg-background font-bold transition active:scale-90 disabled:opacity-30">‹</button>
            <div className="min-w-0 text-center">
              <p className="font-display text-lg font-bold">Week {week} <span className="text-muted-foreground">/ {TOTAL_WEEKS}</span></p>
              <p className="text-xs text-muted-foreground">
                {weekStart(week).toLocaleDateString(undefined, { month: "short", day: "numeric" })} – {new Date(weekStart(week).getTime() + 6 * 86400000).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                {week === curWeek ? " · this week" : ""}
              </p>
            </div>
            <button aria-label="Next week" disabled={week >= TOTAL_WEEKS} onClick={() => setWeek(week + 1)} className="size-9 rounded-full bg-background font-bold transition active:scale-90 disabled:opacity-30">›</button>
          </div>
          <div className="mt-3 flex gap-1">
            {Array.from({ length: TOTAL_WEEKS }, (_, i) => i + 1).map((w) => (
              <button key={w} aria-label={`Week ${w}`} onClick={() => setWeek(w)}
                className={`h-2 flex-1 rounded-full transition-all duration-300 ${w === week ? "scale-y-150 bg-primary" : w < curWeek ? "bg-primary/40" : w === curWeek ? "bg-accent" : "bg-muted"}`} />
            ))}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{TOTAL_WEEKS - curWeek} weeks left after this one</p>
        </div>
        <div className="mt-4 flex gap-3 text-sm">
          <span className="rounded-full bg-card px-3 py-1 shadow-soft"><b>{pending}</b> assignments left</span>
          <span className="rounded-full bg-card px-3 py-1 shadow-soft"><b>{filled}</b> hours planned</span>
        </div>
      </header>

      <main className="mx-auto mt-6 grid max-w-6xl grid-cols-1 gap-6 px-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className={`min-w-0 ${tab === "week" ? "block" : "hidden"} lg:block animate-in fade-in slide-in-from-bottom-4 duration-700`}>
          <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-2">
            {DAYS.map((d, i) => (
              <button key={d} onClick={() => setDay(i)}
                className={`relative shrink-0 rounded-2xl px-4 py-2.5 text-sm font-semibold transition-all duration-300 active:scale-95 ${day === i ? "bg-primary text-primary-foreground shadow-glow" : "bg-card text-muted-foreground hover:text-foreground shadow-soft"}`}>
                {d.slice(0, 3)}
                {i === today && week === curWeek && <span className="absolute right-1.5 top-1.5 size-1.5 animate-pulse rounded-full bg-accent" />}
              </button>
            ))}
          </div>

          <DayClasses key={`c-${day}`} day={day} />
          <div key={`${week}-${day}`} className="mt-3 space-y-2">
            {HOURS.map((h, idx) => {
              const k = `${week}-${day}-${h}`;
              const active = week === curWeek && day === today && h === hour;
              const val = plan[k] ?? "";
              return (
                <label key={k} style={{ animationDelay: `${idx * 25}ms` }}
                  className={`group grid grid-cols-[56px_minmax(0,1fr)] items-center gap-3 rounded-2xl border px-3 py-2.5 transition-all duration-300 animate-in fade-in slide-in-from-bottom-2 fill-mode-both focus-within:scale-[1.01] focus-within:border-primary ${active ? "border-primary bg-primary/10 shadow-glow" : val ? "border-transparent bg-card shadow-soft" : "border-dashed border-border bg-card/40"}`}>
                  <span className={`font-mono text-xs ${active ? "font-bold text-primary" : "text-muted-foreground"}`}>
                    {String(h).padStart(2, "0")}:00
                    {active && <span className="mt-0.5 block text-[10px] uppercase tracking-wider">now</span>}
                  </span>
                  <input aria-label={`${DAYS[day]} ${h}:00`} value={val}
                    onChange={(e) => setPlan({ ...plan, [k]: e.target.value })}
                    placeholder="Add something to study…"
                    className="w-full bg-transparent py-1 text-base outline-hidden placeholder:text-muted-foreground/50" />
                </label>
              );
            })}
          </div>
        </section>

        <aside className={`${tab === "tasks" ? "block" : "hidden"} space-y-5 lg:block animate-in fade-in slide-in-from-right-4 duration-700`}>
          <div className="rounded-3xl bg-gradient-hero p-5 text-primary-foreground shadow-glow">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Reminders</h2>
              <span className="relative flex size-3"><span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-75" /><span className="relative inline-flex size-3 rounded-full bg-accent" /></span>
            </div>
            {alerts.length === 0 ? <p className="mt-2 text-sm opacity-80">Nothing urgent. You're on track ✨</p> : (
              <ul className="mt-3 space-y-2">
                {alerts.map((a, i) => (
                  <li key={a.text} style={{ animationDelay: `${i * 80}ms` }}
                    className="rounded-xl bg-background/15 px-3 py-2 text-sm backdrop-blur-sm animate-in fade-in slide-in-from-left-2 fill-mode-both">
                    {a.tone === "late" ? "⚠️ " : a.tone === "soon" ? "⏰ " : "📚 "}{a.text}
                  </li>
                ))}
              </ul>
            )}
            <button onClick={notify} className="mt-4 w-full rounded-xl bg-background py-2.5 text-sm font-semibold text-foreground transition-transform active:scale-95">🔔 Send me a notification</button>
          </div>

          <div className="rounded-3xl bg-card p-5 shadow-soft">
            <h2 className="font-display text-lg font-bold">Assignments</h2>
            <form className="mt-3 space-y-2" onSubmit={(e) => { e.preventDefault(); if (!title || !due) return; setItems([...items, { id: crypto.randomUUID(), title, due, done: false }]); setTitle(""); setDue(""); }}>
              <input aria-label="Assignment title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Math homework" className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-base outline-hidden transition focus:border-primary" />
              <input aria-label="Due date" type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-base outline-hidden transition focus:border-primary" />
              <button className="w-full rounded-xl bg-primary py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:shadow-glow active:scale-95">+ Add assignment</button>
            </form>
            <ul className="mt-4 space-y-2">
              {sorted.length === 0 && <li className="py-4 text-center text-sm text-muted-foreground">No assignments yet</li>}
              {sorted.map((a) => {
                const late = now && !a.done && new Date(a.due) < now;
                return (
                  <li key={a.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl bg-background p-3 transition-all animate-in fade-in zoom-in-95 duration-300">
                    <button aria-label="Mark done" onClick={() => setItems(items.map((x) => x.id === a.id ? { ...x, done: !x.done } : x))}
                      className={`grid size-6 place-items-center rounded-full border-2 text-xs transition-all duration-300 ${a.done ? "scale-110 border-primary bg-primary text-primary-foreground" : "border-muted-foreground"}`}>{a.done ? "✓" : ""}</button>
                    <div className="min-w-0">
                      <p className={`truncate text-sm font-semibold transition-all ${a.done ? "text-muted-foreground line-through" : ""}`}>{a.title}</p>
                      <p className={`text-xs ${late ? "font-bold text-destructive" : "text-muted-foreground"}`}>{late ? "Overdue · " : ""}{new Date(a.due).toLocaleString(undefined, { weekday: "short", hour: "2-digit", minute: "2-digit", month: "short", day: "numeric" })}</p>
                    </div>
                    <button aria-label="Delete" onClick={() => setItems(items.filter((x) => x.id !== a.id))} className="size-8 rounded-full text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive">✕</button>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>
      </main>

      <nav className="fixed inset-x-4 bottom-4 z-20 grid grid-cols-2 gap-1 rounded-2xl bg-card/90 p-1.5 shadow-glow backdrop-blur-md lg:hidden">
        {(["week", "tasks"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`relative rounded-xl py-3 text-sm font-semibold transition-all duration-300 ${tab === t ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
            {t === "week" ? "📅 Week" : "📝 Assignments"}
            {t === "tasks" && alerts.some((a) => a.tone !== "now") && <span className="absolute right-3 top-2 size-2 animate-pulse rounded-full bg-destructive" />}
          </button>
        ))}
      </nav>
    </div>
  );
}
