import Link from "next/link";
import { Cake, ChevronLeft, ChevronRight, Clock, Heart, MapPin, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MonthPicker } from "@/components/calendar/month-picker";
import { SwipeMonth } from "@/components/calendar/swipe-month";
import { BirthdayRow, birthdayLabel } from "@/components/birthday-pin";
import { PageHeader } from "@/components/page-header";
import { PetSprite } from "@/components/pet/pet-sprite";
import { RoomPage } from "@/components/room-page";
import { deleteEventAction } from "@/app/actions";
import { eventDays, listBirthdays, listEvents } from "@/lib/core";
import { getCharacters } from "@/lib/core/characters";
import { and, eq, gte, lt, sql } from "drizzle-orm";
import { events as eventsTable } from "@/lib/db/schema";
import { db, requireActor } from "@/lib/server";
import { addDays, formatDateTh, formatEventRange, isoToLocalYmd, localToIso, todayIn } from "@/lib/time";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];

function monthShift(ym: string, delta: number) {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ m?: string; d?: string }> }) {
  const { actor } = await requireActor();
  const sp = await searchParams;
  const today = todayIn(actor.tz);
  const validYmd = (v?: string) => {
    if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
    const y = Number(v.slice(0, 4));
    if (y < 1900 || y > 2999) return false;
    const t = new Date(`${v}T00:00:00Z`);
    return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === v;
  };
  const selected = validYmd(sp.d) ? sp.d! : today;
  const mOk = /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.m ?? "") && Number(sp.m!.slice(0, 4)) >= 1900 && Number(sp.m!.slice(0, 4)) <= 2999;
  const month = mOk ? sp.m! : selected.slice(0, 7);

  const first = `${month}-01`;
  const startOffset = new Date(`${first}T00:00:00Z`).getUTCDay();
  const gridStart = addDays(first, -startOffset);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  // ตัดแถวท้ายที่ไม่มีวันของเดือนนี้ออก
  const weeks = cells.slice(0, cells.findLastIndex((d) => d.startsWith(month)) >= 35 ? 42 : cells.findLastIndex((d) => d.startsWith(month)) >= 28 ? 35 : 28);
  // จุดบอกเดือนที่มีนัดในปีที่แสดง: query เดียว เลือกเฉพาะ startAt/endAt ของปีนั้น
  const dotYear = Number(month.slice(0, 4));
  const yFrom = localToIso(`${dotYear}-01-01`, "00:00", actor.tz);
  const yLow = localToIso(addDays(`${dotYear}-01-01`, -367), "00:00", actor.tz);
  const yTo = localToIso(`${dotYear + 1}-01-01`, "00:00", actor.tz);
  const [evts, birthdays, yearRows, nextEvents, characters] = await Promise.all([
    listEvents(db(), actor, { from: cells[0], to: cells[41] }),
    listBirthdays(db(), actor, { from: cells[0], to: cells[41] }),
    db()
      .select({ startAt: eventsTable.startAt, endAt: eventsTable.endAt })
      .from(eventsTable)
      .where(and(eq(eventsTable.coupleId, actor.coupleId), lt(eventsTable.startAt, yTo), gte(eventsTable.startAt, yLow), gte(sql`coalesce(${eventsTable.endAt}, ${eventsTable.startAt})`, yFrom)))
      .all(),
    // นัดถัดไป: มองไปข้างหน้า 90 วันจากวันที่เลือก (หรือจากวันนี้)
    listEvents(db(), actor, { from: selected < today ? today : selected, to: addDays(selected < today ? today : selected, 90) }),
    getCharacters(db(), actor).catch(() => null),
  ]);
  const dotSet = new Set<number>();
  for (const r of yearRows) {
    const s = isoToLocalYmd(r.startAt, actor.tz);
    const e = r.endAt ? isoToLocalYmd(r.endAt, actor.tz) : s;
    const a = s.startsWith(`${dotYear}`) ? Number(s.slice(5, 7)) : 1;
    const b = e.startsWith(`${dotYear}`) ? Number(e.slice(5, 7)) : 12;
    for (let m = a; m <= b; m++) dotSet.add(m);
  }
  const dotMonths = [...dotSet];
  const bdByDay = new Map<string, typeof birthdays>();
  for (const b of birthdays) bdByDay.set(b.date, [...(bdByDay.get(b.date) ?? []), b]);
  const dayBirthdays = bdByDay.get(selected) ?? [];
  const byDay = new Map<string, typeof evts>();
  for (const e of evts) {
    for (const k of eventDays(e, actor.tz)) byDay.set(k, [...(byDay.get(k) ?? []), e]);
  }
  const dayEvents = byDay.get(selected) ?? [];

  // ใต้ปฏิทิน: วันที่เลือกมาก่อน แล้วตามด้วยนัดถัดไปหลังวันนั้น (นับจากวันนี้ถ้าเลือกวันที่ผ่านมาแล้ว)
  const after = selected < today ? addDays(today, -1) : selected;
  const upcoming = nextEvents.filter((e) => isoToLocalYmd(e.startAt, actor.tz) > after && !dayEvents.some((x) => x.id === e.id)).slice(0, 3);

  return (
    <RoomPage
      wide
      floor={
        <>
          <PetSprite character={characters?.partner ? characters.partner.character : (characters?.me ?? null)} mood="happy" pose="stand" size={104} className="-mb-2 shrink-0" />
          <Button asChild size="lg" className="mb-1 min-w-0 flex-1 md:ml-auto md:max-w-xs">
            <Link href={`/calendar/new?d=${selected}`}><Plus /> จดนัดใหม่</Link>
          </Button>
        </>
      }
    >
      <PageHeader back={{ href: "/dashboard", label: "กลับหน้าแรก" }} title="ปฏิทินของเรา" description="แตะวันเพื่อดูนัด">
        <Link href="/agenda" className="flex min-h-11 items-center rounded-full bg-card px-3 md:px-4 text-sm font-semibold text-card-foreground outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring">ดูทั้งหมด</Link>
      </PageHeader>
      <div id="cal" className="grid scroll-mt-4 grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_340px]">
        <div className="-mt-3">
          {/* เชือกกับตะปูแขวนปฏิทิน */}
          <svg viewBox="0 0 360 30" className="mx-auto block w-full max-w-md" aria-hidden focusable="false">
            <path d="M180 8 80 30M180 8 280 30" stroke="var(--wood)" strokeWidth="3" />
            <circle cx="180" cy="8" r="6" fill="var(--wood)" />
          </svg>
          <section aria-label={formatDateTh(first, { month: "long", year: "numeric" })} className="rounded-lg bg-card text-card-foreground shadow-paper">
            <div className="flex items-center justify-between gap-1 rounded-t-lg bg-pop-deep px-1 text-pop-foreground">
              <MonthArrow href={`/calendar?m=${monthShift(month, -1)}&d=${selected}`} label="เดือนก่อน"><ChevronLeft className="size-6" aria-hidden /></MonthArrow>
              <MonthPicker title={formatDateTh(first, { month: "long", year: "numeric" })} month={month} selected={selected} today={today} dotYear={dotYear} dotMonths={dotMonths} />
              <MonthArrow href={`/calendar?m=${monthShift(month, 1)}&d=${selected}`} label="เดือนถัดไป"><ChevronRight className="size-6" aria-hidden /></MonthArrow>
            </div>
            <div className="px-2 pt-2 pb-3 sm:px-4">
              <SwipeMonth prevHref={`/calendar?m=${monthShift(month, -1)}&d=${selected}`} nextHref={`/calendar?m=${monthShift(month, 1)}&d=${selected}`}>
                <div className="grid grid-cols-7 text-center text-sm font-semibold">
                  {WEEKDAYS.map((w) => <div key={w} className="py-1.5">{w}</div>)}
                </div>
                <div className="grid grid-cols-7">
                  {weeks.map((d) => {
                    if (!d.startsWith(month)) return <span key={d} aria-hidden />;
                    const list = byDay.get(d) ?? [];
                    const bds = bdByDay.get(d) ?? [];
                    const isToday = d === today;
                    const isSelected = d === selected;
                    return (
                      <Link
                        key={d}
                        scroll={false}
                        href={`/calendar?m=${month}&d=${d}`}
                        aria-current={isToday ? "date" : undefined}
                        aria-label={[formatDateTh(d, { day: "numeric", month: "long" }), isToday && "วันนี้", isSelected && "เลือกอยู่", list.length > 0 && `${list.length} นัด`, ...bds.map(birthdayLabel)].filter(Boolean).join(", ")}
                        className={cn(
                          "flex min-h-12 min-w-0 flex-col items-center rounded-xl pt-1 pb-1 text-base leading-tight font-medium outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring sm:min-h-20",
                          isSelected && "bg-accent",
                        )}
                      >
                        {/* วันนี้ = วงปากกาล้อมตัวเลข */}
                        <span className={cn("flex size-7 items-center justify-center", isToday && "rounded-[46%_54%_50%_50%] border-[3px] border-pop font-bold")}>{Number(d.slice(8))}</span>
                        <span className="flex h-3.5 items-center gap-0.5">
                          {bds.length > 0 && <Cake className="size-3.5 text-pop-deep dark:text-pop" aria-hidden />}
                          {list.length > 0 && <Heart className="size-3 fill-pop text-pop" aria-hidden />}
                        </span>
                        <span className="mt-0.5 hidden w-full flex-col gap-0.5 px-1 sm:flex" aria-hidden>
                          {list.slice(0, 1).map((e) => <span key={e.id} className="truncate text-center text-xs font-normal">{e.title}</span>)}
                          {list.length > 1 && <span className="text-center text-xs font-normal">อีก {list.length - 1}</span>}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </SwipeMonth>
              {(month !== today.slice(0, 7) || selected !== today) && (
                <div className="flex justify-center pt-2">
                  <Button asChild variant="outline"><Link scroll={false} href={`/calendar?d=${today}`}>กลับมาวันนี้</Link></Button>
                </div>
              )}
            </div>
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <section aria-labelledby="day-title">
            <h2 id="day-title" className="mb-2 text-lg font-bold">{selected === today ? "วันนี้ " : ""}{formatDateTh(selected, { weekday: "long", day: "numeric", month: "long" })}</h2>
            {dayEvents.length === 0 && dayBirthdays.length === 0 ? (
              <p className="bg-card px-4 py-3 text-sm text-card-foreground shadow-paper-sm">ยังไม่มีนัด</p>
            ) : (
              <ul className="flex flex-col gap-2.5">
                {dayBirthdays.map((b) => <BirthdayRow key={b.userId} pin={b} />)}
                {dayEvents.map((e) => (
                  <li key={e.id} className="flex items-start gap-2 bg-card py-3 pr-1 pl-4 text-card-foreground shadow-paper-sm">
                    <div className="min-w-0 flex-1 text-sm leading-snug">
                      <p className="text-base font-bold break-words">{e.title}</p>
                      <p className="mt-1 flex items-center gap-1.5"><Clock className="size-4 shrink-0" aria-hidden />{formatEventRange(e, actor.tz)}</p>
                      {e.location && <p className="mt-1 flex items-start gap-1.5"><MapPin className="size-4 shrink-0" aria-hidden /><span className="min-w-0 break-words">{e.location}</span></p>}
                      {e.description && <p className="mt-2 break-words whitespace-pre-wrap">{e.description}</p>}
                    </div>
                    <form action={deleteEventAction}>
                      <input type="hidden" name="id" value={e.id} />
                      <Button variant="ghost" size="icon" aria-label={`ลบนัด ${e.title}`}><Trash2 className="text-muted-foreground" /></Button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {upcoming.length > 0 && (
            <section aria-labelledby="next-title">
              <h2 id="next-title" className="mb-2 text-lg font-bold">นัดถัดไป</h2>
              <ul className="flex flex-col gap-2.5">
                {upcoming.map((e, i) => {
                  const d = isoToLocalYmd(e.startAt, actor.tz);
                  return (
                    <li key={e.id} className={i % 2 ? "rotate-[0.5deg]" : "-rotate-[0.5deg]"}>
                      <Link scroll={false} href={`/calendar?m=${d.slice(0, 7)}&d=${d}`} className="flex min-h-14 items-center gap-3 bg-card px-4 py-2.5 text-sm leading-snug text-card-foreground outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring">
                        <strong className="w-20 shrink-0">{formatDateTh(d, { weekday: "short", day: "numeric", month: "short" })}</strong>
                        <span className="min-w-0 flex-1">
                          <span className="line-clamp-2 font-semibold break-words">{e.title}</span>
                          <span className="line-clamp-1 break-words">{formatEventRange(e, actor.tz)}</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      </div>
    </RoomPage>
  );
}

function MonthArrow({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  return (
    <Link scroll={false} href={href} aria-label={label} className="flex size-12 shrink-0 items-center justify-center rounded-lg outline-none hover:bg-black/15 focus-visible:ring-[3px] focus-visible:ring-ring">
      {children}
    </Link>
  );
}
