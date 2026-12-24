"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Cake, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import { loadAgendaAction } from "@/app/(app)/agenda-actions";
import type { AgendaEvent, AgendaPage } from "@/lib/core/agenda";
import type { BirthdayPin } from "@/lib/core/birthday";
import { formatDateTh, formatTime, isoToLocalYmd } from "@/lib/time";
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

/** เนื้อหาหน้า /agenda: หัวหน้าเพจ ตัวกรอง และนัดแยกตามเดือน */
export function AgendaCard({
  initial,
  today,
  tz,
  initialFilter = { id: "upcoming" },
}: {
  initial: AgendaPage | null;
  today: string;
  tz: string;
  initialFilter?: AgendaFilter;
}) {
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
    // เก็บตัวกรองไว้ใน URL (replaceState ไม่ทำให้ server render ซ้ำ) ให้รีเฟรช/ย้อนกลับแล้วยังอยู่
    if (typeof window !== "undefined") {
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
    const out: { ym: string; rows: Row[]; n: number }[] = [];
    for (const r of rows) {
      const ym = r.day.slice(0, 7);
      let g = out[out.length - 1];
      if (!g || g.ym !== ym) out.push((g = { ym, rows: [], n: 0 }));
      g.rows.push(r);
      if (r.kind === "event") g.n++;
    }
    return out;
  }, [data.items, data.birthdays, tz, desc]);

  const n = data.items.length;
  const label = rangeLabel(filter, today);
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
    <div className="flex min-w-0 flex-col gap-3">
      <div aria-live="polite" className="-mb-2">
        <PageHeader
          title="กิจกรรมของเรา"
          description={loading ? "กำลังโหลด…" : `${data.nextCursor ? "อย่างน้อย " : ""}${n} นัด, ${filter.id === "upcoming" ? "ทั้งหมดที่กำลังมา" : label}`}
          back={{ href: "/calendar", label: "กลับไปหน้าปฏิทิน" }}
        />
      </div>
        <div className="relative">
          <div role="radiogroup" aria-label="ช่วงเวลา" className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] md:mx-0 md:px-1 [&::-webkit-scrollbar]:hidden">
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
                  className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:outline-none ${
                    active ? "bg-primary text-primary-foreground" : "bg-card text-card-foreground hover:bg-accent"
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


      <div aria-busy={loading || more}>
        {error && (
          <div role="alert" className="mb-3 flex items-center justify-between gap-2 rounded-lg bg-card px-3 py-2 text-sm text-destructive shadow-paper-sm">
            <span className="min-w-0 break-words">{error.msg}</span>
            <Button variant="outline" onClick={() => (error.op === "more" ? loadMore() : fetchFirst(filter, 0))}>ลองใหม่</Button>
          </div>
        )}
        {loading && n === 0 && groups.length === 0 ? (
          <div className="flex items-center gap-2 py-6 text-sm"><Loader2 className="size-4 animate-spin" /> กำลังโหลด…</div>
        ) : groups.length === 0 ? (
          error ? null :
          <div className="flex flex-col items-start gap-3 rounded-lg bg-card p-4 text-sm text-card-foreground shadow-paper">
            {EMPTY_TEXT[filter.id]}
            <Button asChild variant="outline"><Link href="/calendar/new">เพิ่มนัด</Link></Button>
          </div>
        ) : (
          <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
            {groups.map((g) => {
              const month = formatDateTh(`${g.ym}-01`, { month: "long", year: "numeric" });
              return (
                <section key={g.ym} aria-label={month} className="pb-4">
                  <h2 className="sticky top-0 z-10 flex items-baseline justify-between gap-2 bg-background py-1.5 text-base font-bold max-md:pt-[max(0.375rem,env(safe-area-inset-top))]">
                    <span className="min-w-0">{month}</span>
                    <span className="shrink-0 text-sm font-normal">{g.n} นัด</span>
                  </h2>
                  <ul className="flex flex-col gap-1.5 border-l-8 border-pop-deep shadow-paper">
                    {g.rows.map((r) => (r.kind === "event" ? <EventRow key={r.key} e={r.e} day={r.day} today={today} tz={tz} /> : <BirthdayRow key={r.key} b={r.b} />))}
                  </ul>
                </section>
              );
            })}
            {data.nextCursor && (
              <div className="flex justify-center py-2">
                <Button variant="outline" onClick={loadMore} disabled={more || loading}>
                  {more && <Loader2 className="animate-spin" />} โหลดเพิ่ม
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const calHref = (day: string) => `/calendar?m=${day.slice(0, 7)}&d=${day}`;

const ROW = "flex min-h-14 items-center gap-3 py-2 pr-3.5 pl-2.5 focus-visible:relative focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:outline-none";

/** ชื่อวันแบบสั้นตามแบบ เช่น "ศุกร์" "พฤหัส" */
const weekday = (day: string) => formatDateTh(day, { weekday: "long" }).replace(/^วัน/, "").replace("พฤหัสบดี", "พฤหัส");

function DateBlock({ day }: { day: string }) {
  return (
    <div className="flex w-12 shrink-0 flex-col items-center leading-tight">
      <span className="text-2xl font-bold">{Number(day.slice(8, 10))}</span>
      <span className="text-sm">{weekday(day)}</span>
    </div>
  );
}

function EventRow({ e, day, today, tz }: { e: AgendaEvent; day: string; today: string; tz: string }) {
  const endDay = e.endAt ? isoToLocalYmd(e.endAt, tz) : day;
  const multiDay = endDay !== day;
  const ongoing = day < today && endDay >= today;
  const until = `ถึง${weekday(endDay)} ${formatDateTh(endDay, { day: "numeric", month: "short" })}`;
  const time = multiDay
    ? e.allDay
      ? until
      : `${formatTime(e.startAt, tz)} ${until} ${formatTime(e.endAt!, tz)}`
    : e.allDay
      ? "ทั้งวัน"
      : formatTime(e.startAt, tz) + (e.endAt ? ` ถึง ${formatTime(e.endAt, tz)}` : "");
  return (
    // นัดของวันนี้เป็นกระดาษเหลือง
    <li className={`bg-card text-card-foreground ${day === today || ongoing ? "note-paper" : ""}`}>
      <Link href={calHref(day)} className={`${ROW} hover:bg-accent`}>
        <DateBlock day={day} />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-base leading-snug font-semibold break-words">{e.title}</p>
          <p className="line-clamp-2 text-sm break-words">
            {ongoing && <span className="mr-1.5 rounded bg-accent px-1.5 py-0.5 text-accent-foreground">กำลังอยู่ในช่วงนัด</span>}
            {time}
            {e.location && ` ${e.location}`}
          </p>
        </div>
      </Link>
    </li>
  );
}

function BirthdayRow({ b }: { b: BirthdayPin }) {
  return (
    <li className="bg-card">
      <Link href={calHref(b.date)} className={`${ROW} bg-pink-100 text-pink-950 hover:bg-pink-200 dark:bg-pink-950/70 dark:text-pink-50 dark:hover:bg-pink-900/70`}>
        <DateBlock day={b.date} />
        <p className="line-clamp-2 min-w-0 flex-1 text-base leading-snug font-semibold break-words">วันเกิด {b.name}{b.isMe ? " (ฉัน)" : ""}</p>
        <Cake className="size-5 shrink-0 text-pink-700 dark:text-pink-200" role="img" aria-label="วันเกิด" />
      </Link>
    </li>
  );
}
