import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Study Week — Planner & Reminders" }, { name: "description", content: "Weekly hourly study planner with assignment reminders." }] }),
  component: Index,
});

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const HOURS = Array.from({ length: 16 }, (_, i) => i + 7); // 7:00–22:00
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
  const [alerts, setAlerts] = useState<string[]>([]);

  useEffect(() => { setNow(new Date()); const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []);

  const today = now ? (now.getDay() + 6) % 7 : -1;
  const hour = now?.getHours() ?? -1;

  // reminders: assignment due within 24h, and current hour's task
  useEffect(() => {
    if (!now) return;
    const list: string[] = [];
    items.forEach((a) => {
      if (a.done) return;
      const diff = new Date(a.due).getTime() - now.getTime();
      if (diff < 0) list.push(`⚠️ "${a.title}" is overdue!`);
      else if (diff < 86400000) list.push(`⏰ "${a.title}" is due in ${Math.ceil(diff / 3600000)}h`);
    });
    const task = plan[`${today}-${hour}`];
    if (task) list.unshift(`📚 Now (${hour}:00): ${task}`);
    setAlerts(list);
  }, [now, items, plan, today, hour]);

  const notify = () => {
    if (!("Notification" in window)) return;
    Notification.requestPermission().then((p) => { if (p === "granted") alerts.forEach((a) => new Notification("Study reminder", { body: a })); });
  };

  const sorted = useMemo(() => [...items].sort((a, b) => a.due.localeCompare(b.due)), [items]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b-4 border-foreground bg-primary px-6 py-6 text-primary-foreground">
        <h1 className="text-4xl font-black tracking-tight">Study Week</h1>
        <p className="mt-1 opacity-80">Plan every hour. Never miss an assignment.</p>
      </header>

      <main className="mx-auto grid max-w-7xl gap-6 p-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="overflow-x-auto rounded-xl border-2 border-foreground bg-card">
          <table className="w-full min-w-[760px] border-collapse text-sm">
            <thead>
              <tr>
                <th className="w-16 border-b-2 border-foreground p-2"></th>
                {DAYS.map((d, i) => (
                  <th key={d} className={`border-b-2 border-foreground p-2 font-bold ${i === today ? "bg-accent text-accent-foreground" : ""}`}>{d}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {HOURS.map((h) => (
                <tr key={h}>
                  <td className="border-t border-border p-1 text-right font-mono text-xs text-muted-foreground">{h}:00</td>
                  {DAYS.map((_, d) => {
                    const k = `${d}-${h}`;
                    const active = d === today && h === hour;
                    return (
                      <td key={k} className={`border-l border-t border-border p-0 ${active ? "bg-accent" : d === today ? "bg-secondary" : ""}`}>
                        <input
                          aria-label={`${DAYS[d]} ${h}:00`}
                          value={plan[k] ?? ""}
                          onChange={(e) => setPlan({ ...plan, [k]: e.target.value })}
                          placeholder="·"
                          className="w-full bg-transparent px-2 py-1.5 outline-hidden placeholder:text-muted-foreground/40 focus:bg-muted"
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <aside className="space-y-6">
          <div className="rounded-xl border-2 border-foreground bg-accent p-4 text-accent-foreground">
            <h2 className="text-lg font-black">Reminders</h2>
            {alerts.length === 0 ? <p className="mt-2 text-sm opacity-80">Nothing urgent. Nice!</p> : (
              <ul className="mt-2 space-y-1 text-sm">{alerts.map((a, i) => <li key={i}>{a}</li>)}</ul>
            )}
            <button onClick={notify} className="mt-3 rounded-md border-2 border-foreground bg-background px-3 py-1 text-sm font-bold text-foreground">Send browser notification</button>
          </div>

          <div className="rounded-xl border-2 border-foreground bg-card p-4">
            <h2 className="text-lg font-black">Assignments</h2>
            <form className="mt-3 space-y-2" onSubmit={(e) => { e.preventDefault(); if (!title || !due) return; setItems([...items, { id: crypto.randomUUID(), title, due, done: false }]); setTitle(""); setDue(""); }}>
              <input aria-label="Assignment title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Assignment name" className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" />
              <input aria-label="Due date" type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" />
              <button className="w-full rounded-md bg-primary py-2 text-sm font-bold text-primary-foreground">Add assignment</button>
            </form>
            <ul className="mt-4 space-y-2">
              {sorted.map((a) => {
                const late = now && !a.done && new Date(a.due) < now;
                return (
                  <li key={a.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-md border border-border p-2">
                    <input type="checkbox" checked={a.done} onChange={() => setItems(items.map((x) => x.id === a.id ? { ...x, done: !x.done } : x))} />
                    <div className="min-w-0">
                      <p className={`truncate text-sm font-semibold ${a.done ? "line-through opacity-50" : ""}`}>{a.title}</p>
                      <p className={`text-xs ${late ? "text-destructive font-bold" : "text-muted-foreground"}`}>{new Date(a.due).toLocaleString()}</p>
                    </div>
                    <button aria-label="Delete" onClick={() => setItems(items.filter((x) => x.id !== a.id))} className="text-muted-foreground hover:text-destructive">✕</button>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>
      </main>
    </div>
  );
}
