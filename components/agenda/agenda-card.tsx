"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Cake, CalendarHeart, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { loadAgendaAction } from "@/app/(app)/agenda-actions";
import type { AgendaEvent, AgendaPage } from "@/lib/core/agenda";
import type { BirthdayPin } from "@/lib/core/birthday";
import { formatDateTh, formatEventRange, formatTime, isoToLocalYmd } from "@/lib/time";
import { FILTER_CHIPS, filterQuery, filterToSearch, rangeLabel, type AgendaFilter, type FilterId } from "./filters";
import { RangeSheet } from "./range-sheet";

type State = { items: AgendaEvent[]; birthdays: BirthdayPin[]; nextCursor: string | null };
type Row =
  | { kind: "event"; day: string; key: string; e: AgendaEvent }
  | { kind: "birthday"; day: string; key: string; b: BirthdayPin };

const EMPTY_TEXT: Record<FilterId, string> = {
  upcoming: "ไม่มีนัดในช่วงนี้",
  month: "ไม่มีนัดในช่วงนี้",
  m3: "ไม่มีนัดในช่วงนี้",
  m6: "ไม่มีนัดในช่วงนี้",
  custom: "ไม่มีนัดในช่วงนี้",
  past: "ยังไม่มีนัดที่ผ่านมา",
};

const PREVIEW_ROWS = 5;

/** variant "card" = การ์ดบนภาพรวม (มือถือโชว์ตัวอย่าง 5 แถว + ดูทั้งหมด); "page" = หน้า /agenda เต็ม (ไม่มีกล่องเลื่อนซ้อน) */
export function AgendaCard({
  initial,
  today,
  tz,
  variant = "card",
  initialFilter = { id: "upcoming" },
  headerLink = { href: "/calendar", label: "เปิดปฏิทิน →" },
}: {
  initial: AgendaPage | null;
  today: string;
  tz: string;
  variant?: "card" | "page";
  initialFilter?: AgendaFilter;
  /** ลิงก์มุมขวาของหัวการ์ด (ในหน้าปฏิทินชี้ไป /agenda แทน) */
  headerLink?: { href: string; label: string };
}) {
  const isPage = variant === "page";
  const [filter, setFilter] = useState<AgendaFilter>(initialFilter);
  const [data, setData] = useState<State>(initial ?? { items: [], birthdays: [], nextCursor: null });
  const [loading, setLoading] = useState(initial === null);
  const [more, setMore] = useState(false);
  const [error, setError] = useState<{ op: "first" | "more"; msg: string } | null>(null);
  const [sheet, setSheet] = useState(false);
  const seq = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const customRef = useRef<HTMLButtonElement>(null);
  const chipRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const filterRef = useRef(filter);
  filterRef.current = filter;
  const dataRef = useRef(data);
  dataRef.current = data;

  // โหลดหน้าแรกพลาด: ทิ้งข้อมูลของตัวกรองเก่า (กัน cursor เก่าปนกับตัวกรองใหม่) แล้วให้ retry ทำ op เดิม
  const failFirst = (msg: string) => {
    setData({ items: [], birthdays: [], nextCursor: null });
    setError({ op: "first", msg });
  };

  const fetchFirst = useCallback(
    (f: AgendaFilter, delay: number) => {
      const my = ++seq.current;
      if (timer.current) clearTimeout(timer.current);
      setLoading(true);
      setMore(false);
      setError(null);
      timer.current = setTimeout(async () => {
        try {
          const r = await loadAgendaAction(filterQuery(f, today));
          if (my !== seq.current) return; // ตัวกรองเปลี่ยนไปแล้ว — ทิ้งผลเก่า
          if (r.ok) setData({ items: r.page.items, birthdays: r.page.birthdays, nextCursor: r.page.nextCursor });
          else failFirst(r.error);
        } catch {
          if (my === seq.current) failFirst("โหลดนัดไม่สำเร็จ ลองใหม่อีกครั้ง");
        } finally {
          if (my === seq.current) setLoading(false);
        }
      }, delay);
    },
    [today],
  );

  // SSR ไม่สำเร็จ (initial = null) → โหลดเองครั้งแรก
  useEffect(() => {
    if (initial === null) fetchFirst(initialFilter, 0);
    return () => {
      seq.current++;
      if (timer.current) clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function choose(f: AgendaFilter) {
    setFilter(f);
    // หน้า /agenda: เก็บตัวกรองไว้ใน URL (replaceState ไม่ทำให้ server render ซ้ำ) ให้รีเฟรช/ย้อนกลับแล้วยังอยู่
    if (isPage && typeof window !== "undefined") {
      const q = filterToSearch(f);
      window.history.replaceState(window.history.state, "", `/agenda${q ? `?${q}` : ""}`);
    }
    fetchFirst(f, 150);
  }

  async function loadMore() {
    const cur = dataRef.current.nextCursor;
    if (!cur || more || loading) return;
    const my = seq.current;
    const f = filterRef.current;
    setMore(true);
    setError(null);
    try {
      const r = await loadAgendaAction({ ...filterQuery(f, today), cursor: cur });
      if (my !== seq.current) return;
      if (r.ok) setData((d) => ({ items: [...d.items, ...r.page.items], birthdays: [...d.birthdays, ...r.page.birthdays], nextCursor: r.page.nextCursor }));
      else setError({ op: "more", msg: r.error });
    } catch {
      if (my === seq.current) setError({ op: "more", msg: "โหลดเพิ่มไม่สำเร็จ ลองใหม่อีกครั้ง" });
    } finally {
      if (my === seq.current) setMore(false);
    }
  }

  const desc = filterQuery(filter, today).order === "desc";
  const groups = useMemo(() => {
    const rows: Row[] = [
      ...data.items.map((e): Row => ({ kind: "event", day: isoToLocalYmd(e.startAt, tz), key: `e${e.id}`, e })),
      ...data.birthdays.map((b): Row => ({ kind: "birthday", day: b.date, key: `b${b.userId}${b.date}`, b })),
    ];
    // วันเดียวกัน: วันเกิดขึ้นก่อน; ลำดับวันตาม order ของตัวกรอง
    rows.sort((x, y) => (x.day === y.day ? (x.kind === y.kind ? 0 : x.kind === "birthday" ? -1 : 1) : x.day < y.day ? -1 : 1) * (desc && x.day !== y.day ? -1 : 1));
    const out: { ym: string; rows: Row[]; n: number; start: number }[] = [];
    let idx = 0;
    for (const r of rows) {
      const ym = r.day.slice(0, 7);
      let g = out[out.length - 1];
      if (!g || g.ym !== ym) out.push((g = { ym, rows: [], n: 0, start: idx }));
      g.rows.push(r);
      idx++;
      if (r.kind === "event") g.n++;
    }
    return out;
  }, [data.items, data.birthdays, tz, desc]);

  const n = data.items.length;
  const label = rangeLabel(filter, today);
  const totalRows = n + data.birthdays.length;
  const onChipKey = (e: React.KeyboardEvent, i: number) => {
    const n = FILTER_CHIPS.length;
    const j = e.key === "ArrowRight" || e.key === "ArrowDown" ? (i + 1) % n : e.key === "ArrowLeft" || e.key === "ArrowUp" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (j < 0) return;
    e.preventDefault();
    const next = FILTER_CHIPS[j];
    chipRefs.current[next.id]?.focus();
    // เลือกตามโฟกัส (ยกเว้น "กำหนดเอง" ที่ต้องกดเพื่อเปิดแผ่นเลือกวัน)
    if (next.id !== "custom" && filterRef.current.id !== next.id) choose({ id: next.id });
  };

  return (
    <Shell isPage={isPage} headerLink={headerLink}>
        <div className="relative">
          <div role="radiogroup" aria-label="ช่วงเวลา" className={`flex gap-2 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${isPage ? "-mx-4 px-4 md:mx-0 md:px-0" : "-mx-5 px-5"}`}>
            {FILTER_CHIPS.map((c, i) => {
              const active = filter.id === c.id;
              const isCustom = c.id === "custom";
              return (
                <button
                  key={c.id}
                  ref={(el) => {
                    chipRefs.current[c.id] = el;
                    if (isCustom) customRef.current = el;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  tabIndex={active ? 0 : -1}
                  onKeyDown={(e) => onChipKey(e, i)}
                  onClick={() => {
                    if (isCustom) setSheet(true);
                    else if (!active) choose({ id: c.id });
                  }}
                  className={`relative h-9 shrink-0 rounded-full border px-3.5 text-sm whitespace-nowrap transition-colors after:absolute after:-inset-y-1 after:inset-x-0 after:content-[''] focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none ${
                    active ? "border-primary bg-primary text-primary-foreground" : "bg-muted text-foreground hover:bg-accent"
                  }`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
          <RangeSheet
            open={sheet}
            today={today}
            initial={{ from: filter.id === "custom" ? filter.from : undefined, to: filter.id === "custom" ? filter.to : undefined }}
            onClose={() => {
              setSheet(false);
              customRef.current?.focus();
            }}
            onApply={(r) => {
              setSheet(false);
              customRef.current?.focus();
              choose({ id: "custom", from: r.from, to: r.to });
            }}
          />
        </div>

        <p className="text-xs text-muted-foreground" aria-live="polite">
          {loading ? "กำลังโหลด…" : `${data.nextCursor ? "อย่างน้อย " : ""}${n} นัด · ${label}`}
        </p>

        <div className={isPage ? "" : "sm:-mx-1 sm:max-h-[60vh] sm:overflow-y-auto sm:px-1"} aria-busy={loading || more}>
          {error && (
            <div role="alert" className="mb-2 flex items-center justify-between gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              <span>{error.msg}</span>
              <Button size="sm" variant="outline" onClick={() => (error.op === "more" ? loadMore() : fetchFirst(filter, 0))}>ลองใหม่</Button>
            </div>
          )}
          {loading && n === 0 && groups.length === 0 ? (
            <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> กำลังโหลด…</div>
          ) : groups.length === 0 ? (
            error ? null :
            <div className="flex flex-col items-start gap-2 py-3 text-sm text-muted-foreground">
              {EMPTY_TEXT[filter.id]}
              <Button asChild size="sm" variant="outline"><Link href="/calendar#cal-form">เพิ่มนัด</Link></Button>
            </div>
          ) : (
            <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
              {groups.map((g) => (
                <section key={g.ym} className={!isPage && g.start >= PREVIEW_ROWS ? "max-sm:hidden" : undefined} aria-label={formatDateTh(`${g.ym}-01`, { month: "long", year: "numeric" })}>
                  <h3 className={`py-1.5 text-xs font-medium text-muted-foreground ${isPage ? "sticky top-[calc(max(0.75rem,env(safe-area-inset-top))_+_3.0625rem)] z-10 bg-background md:top-0" : "bg-card sm:sticky sm:top-0 sm:z-10"}`}>
                    {formatDateTh(`${g.ym}-01`, { month: "long", year: "numeric" })} · {g.n} นัด
                  </h3>
                  <ul className="flex flex-col gap-1 pb-2">
                    {g.rows.map((r, ri) => {
                      const hide = !isPage && g.start + ri >= PREVIEW_ROWS ? "max-sm:hidden" : undefined;
                      return r.kind === "event" ? <EventRow key={r.key} e={r.e} day={r.day} today={today} tz={tz} cls={hide} /> : <BirthdayRow key={r.key} b={r.b} cls={hide} />;
                    })}
                  </ul>
                </section>
              ))}
              {!isPage && (totalRows > PREVIEW_ROWS || data.nextCursor) && (
                <Button asChild variant="outline" className="mt-1 h-11 w-full sm:hidden">
                  <Link href={`/agenda${filterToSearch(filter) ? `?${filterToSearch(filter)}` : ""}`}>ดูทั้งหมด ({n}{data.nextCursor ? "+" : ""})</Link>
                </Button>
              )}
              {data.nextCursor && (
                <div className={`flex justify-center py-2 ${isPage ? "" : "max-sm:hidden"}`}>
                  <Button variant="outline" size="sm" onClick={loadMore} disabled={more || loading}>
                    {more && <Loader2 className="animate-spin" />} โหลดเพิ่ม
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
    </Shell>
  );
}

function Shell({ isPage, headerLink, children }: { isPage: boolean; headerLink: { href: string; label: string }; children: React.ReactNode }) {
  if (isPage) return <div className="flex min-w-0 flex-col gap-3">{children}</div>;
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle><CalendarHeart className="size-4 text-primary" /> กิจกรรมของเรา</CardTitle>
        <Link href={headerLink.href} className="text-sm font-medium text-primary underline underline-offset-4 hover:decoration-2">{headerLink.label}</Link>
      </CardHeader>
      <CardContent className="flex min-w-0 flex-col gap-3">{children}</CardContent>
    </Card>
  );
}

const calHref = (day: string) => `/calendar?m=${day.slice(0, 7)}&d=${day}`;

function DateBlock({ day, pink }: { day: string; pink?: boolean }) {
  return (
    <div className={`flex size-11 shrink-0 flex-col items-center justify-center rounded-lg leading-tight ${pink ? "bg-pink-200 text-pink-900 dark:bg-pink-500/30 dark:text-pink-50" : "bg-muted"}`}>
      <span className="text-base font-semibold">{Number(day.slice(8, 10))}</span>
      <span className={`text-[0.625rem] ${pink ? "" : "text-muted-foreground"}`}>{formatDateTh(day, { weekday: "short" })}</span>
    </div>
  );
}

function EventRow({ e, day, today, tz, cls }: { e: AgendaEvent; day: string; today: string; tz: string; cls?: string }) {
  const endDay = e.endAt ? isoToLocalYmd(e.endAt, tz) : day;
  const multiDay = endDay !== day;
  const ongoing = day < today && endDay >= today;
  const sub = multiDay ? formatEventRange(e, tz) : e.allDay ? "ทั้งวัน" : formatTime(e.startAt, tz) + (e.endAt ? ` – ${formatTime(e.endAt, tz)}` : "");
  return (
    <li className={cls}>
      <Link href={calHref(day)} className="flex min-h-14 items-center gap-3 rounded-lg px-1.5 py-1.5 text-sm hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none">
        <DateBlock day={day} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{e.title}</p>
          <p className="truncate text-xs text-muted-foreground">
            {ongoing && <span className="mr-1.5 rounded bg-accent px-1.5 py-0.5 text-[0.625rem] text-accent-foreground">กำลังอยู่ในช่วงนัด</span>}
            {sub}
          </p>
        </div>
      </Link>
    </li>
  );
}

function BirthdayRow({ b, cls }: { b: BirthdayPin; cls?: string }) {
  return (
    <li className={cls}>
      <Link href={calHref(b.date)} className="flex min-h-14 items-center gap-3 rounded-lg bg-pink-100 px-1.5 py-1.5 text-sm text-pink-950 hover:bg-pink-200 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none dark:bg-pink-950/70 dark:text-pink-50 dark:hover:bg-pink-900/70">
        <DateBlock day={b.date} pink />
        <p className="flex min-w-0 flex-1 items-center gap-2 font-medium">
          <Cake className="size-4 shrink-0 text-pink-700 dark:text-pink-200" role="img" aria-label="วันเกิด" />
          <span className="truncate">วันเกิด {b.name}{b.isMe ? " (ฉัน)" : ""}</span>
        </p>
      </Link>
    </li>
  );
}
