import Link from "next/link";
import { ChevronRight, PawPrint, Settings } from "lucide-react";
import { toggleItemAction } from "@/app/actions";
import { Planks } from "@/components/home/planks";
import { PlanJar } from "@/components/home/plan-jar";
import { WoodShelf } from "@/components/home/wood-shelf";
import { TaskButton } from "@/components/home/task-button";
import { skyAt, WindowView } from "@/components/home/window-view";
import { MobileMenu } from "@/components/mobile-menu";
import { moodLabel } from "@/components/mood";
import { MoodFace } from "@/components/pet/pet-sprite";
import { RoomClient } from "@/components/pet/room-client";
import { getRoomState, getSummary } from "@/lib/core";
import { db, requireActor } from "@/lib/server";
import { DEFAULT_TZ, daysBetween, formatDateTh, formatTime, isoToLocalYmd } from "@/lib/time";
import { cn } from "@/lib/utils";

type Summary = Awaited<ReturnType<typeof getSummary>>;

const TASKS_SHOWN = 3;
const focus = "outline-none focus-visible:ring-[3px] focus-visible:ring-ring";
const iconButton = cn("flex size-11 shrink-0 items-center justify-center rounded-full bg-card text-card-foreground hover:bg-accent", focus);

/** หน้าแรก = ห้องของน้อง: ของแต่ละชิ้นในห้องคือทางเข้าแต่ละหน้า */
export default async function HomePage() {
  const { actor } = await requireActor();
  const tz = actor.tz || DEFAULT_TZ;
  const [s, room] = await Promise.all([
    getSummary(db(), actor),
    // ระบบน้องมีปัญหาก็ยังเปิดหน้าแรกได้
    getRoomState(db(), actor).catch(() => null),
  ]);
  const together = s.couple.anniversary ? daysBetween(s.couple.anniversary, s.today) : null;
  const counting = together !== null && together >= 0;

  return (
    // data-room-home: layout ถอดระยะขอบของ <main> ให้ห้องเต็มจอ
    <div data-room-home className="flex min-h-dvh flex-col">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-9 md:max-w-xl md:justify-center lg:max-w-4xl md:px-8 md:pt-8 xl:max-w-7xl">
        <header className="flex items-start gap-2 md:items-center">
          <MobileMenu className="mr-1" />
          <div className="min-w-0 flex-1">
            <h1 className={cn("truncate text-2xl leading-tight font-bold", counting && "md:sr-only")}>{s.couple.name}</h1>
            {counting && <p className="text-sm md:text-2xl md:font-bold">อยู่ด้วยกันมา {together!.toLocaleString("th-TH")} วัน</p>}
          </div>
          <Link href="/room" aria-label="ห้องของน้อง" className={cn(iconButton, "md:hidden")}><PawPrint className="size-5" aria-hidden /></Link>
          <Link href="/settings" aria-label="ตั้งค่า" className={cn(iconButton, "md:hidden")}><Settings className="size-5" aria-hidden /></Link>
        </header>
        <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-[2.35fr_2.6fr] xl:gap-8 [&>*]:min-w-0">
          <div className="grid grid-cols-[1fr_1.12fr] items-start gap-4 xl:grid-cols-[1fr_1.35fr] xl:gap-8 [&>*]:min-w-0">
            <WallCalendar s={s} tz={tz} />
            <CheckinWindow s={s} tz={tz} partnerCharacter={room?.partner?.character ?? null} />
          </div>
          <div className="grid grid-cols-[1.2fr_1fr] items-start gap-4 xl:gap-8 [&>*]:min-w-0">
            <TaskNote items={s.openItems} />
            <Shelf plan={s.activePlans[0]} note={s.recentNotes[0]} />
          </div>
        </div>
      </div>
      <section aria-label="น้องของเรา" className="on-floor relative border-t-[12px] border-trim bg-floor pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Planks />
        {room ? (
          <RoomClient initial={room} tz={tz} variant="home" />
        ) : (
          <p className="relative px-5 py-16 text-center text-sm">น้องยังไม่ออกมา ลองเปิดหน้านี้ใหม่อีกครั้ง</p>
        )}
      </section>
    </div>
  );
}

/** ปฏิทินฉีก: วันนี้ + นัดถัดไปของวันนี้ (ไม่มี = นัดแรกใน 6 วันข้างหน้า) */
function WallCalendar({ s, tz }: { s: Summary; tz: string }) {
  const now = new Date().toISOString();
  // นัดที่จบแล้วของวันนี้ไม่ต้องโชว์ (ไม่มีเวลาจบ = นับจากเวลาเริ่ม)
  const ahead = s.upcomingEvents.filter((e) => e.allDay || (e.endAt ?? e.startAt) >= now);
  const isToday = (e: Summary["upcomingEvents"][number]) => isoToLocalYmd(e.startAt, tz) <= s.today;
  const todays = ahead.filter(isToday);
  const next = todays[0] ?? ahead[0];
  const birthday = s.birthdays.find((b) => b.date === s.today);
  const more = todays.length - 1;
  return (
    <Link href="/calendar" className={cn("white-paper flex min-h-48 flex-col overflow-hidden rounded-md bg-card text-center text-card-foreground shadow-paper", focus)}>
      <span className="bg-pop-deep px-2 py-1.5 text-sm font-semibold text-pop-foreground">
        {formatDateTh(s.today, { weekday: "short" })} {formatDateTh(s.today, { month: "long" })}
      </span>
      <span className="pt-1.5 text-7xl leading-none font-bold xl:pt-4 xl:text-[7rem]">{formatDateTh(s.today, { day: "numeric" })}</span>
      <span className="my-auto flex flex-col px-2.5 py-2 text-sm leading-snug">
        {birthday && <strong className="line-clamp-2 break-words">วันเกิด{birthday.isMe ? "ของเรา" : ` ${birthday.name}`} 🎂</strong>}
        {next ? (
          <>
            <strong>{todays[0] ? (next.allDay ? "ทั้งวัน" : formatTime(next.startAt, tz)) : formatDateTh(isoToLocalYmd(next.startAt, tz), { weekday: "short", day: "numeric", month: "short" })}</strong>
            <span className="line-clamp-2 break-words">{next.title}</span>
            {more > 0 && <span>และอีก {more} นัด</span>}
          </>
        ) : (
          !birthday && <span>สัปดาห์นี้ยังว่าง</span>
        )}
      </span>
    </Link>
  );
}

/** หน้าต่าง: ม่านปิด = เรายังไม่เช็กอิน · เปิดแล้วเห็นว่าอีกฝ่ายเป็นยังไง */
function CheckinWindow({ s, tz, partnerCharacter }: { s: Summary; tz: string; partnerCharacter: string | null }) {
  const { doneByMe, doneByPartner, partnerToday, streak } = s.checkin;
  const partner = s.couple.partner?.name;
  const hour = Number(formatTime(new Date().toISOString(), tz).slice(0, 2));
  const mood = doneByMe && partner && doneByPartner ? partnerToday?.mood : undefined;
  let title: string;
  let sub: string;
  if (!doneByMe) {
    title = partner && doneByPartner ? `${partner} เช็กอินแล้ว` : "วันนี้เป็นไงบ้าง";
    sub = partner && doneByPartner ? "เปิดม่านดู" : "แตะเพื่อเช็กอิน";
  } else if (!partner) {
    title = "เช็กอินแล้ว";
    sub = `${streak} วันติดกัน`;
  } else if (doneByPartner) {
    title = partner;
    sub = partnerToday?.need ? `อยากได้: ${partnerToday.need}` : `เช็กอินครบ ${streak} วันติดกัน`;
  } else {
    title = "เช็กอินแล้ว";
    sub = `รอ ${partner} อยู่`;
  }
  return (
    <Link href="/checkin" className={cn("relative block rounded-lg", focus)}>
      <WindowView sky={skyAt(hour)} open={doneByMe} />
      <span className="white-paper absolute inset-x-0 top-[48%] mx-auto flex w-[74%] -translate-y-1/2 flex-col rounded-[10px] bg-card px-2.5 py-2 text-center text-sm leading-snug text-card-foreground">
        {mood && <MoodFace character={partnerCharacter} mood={mood} size={44} title={moodLabel(mood)} className="mx-auto -mt-1" />}
        <strong className={cn("break-words", mood ? "line-clamp-1" : "line-clamp-2")}>{title}</strong>
        <span className="line-clamp-2 break-words">{sub}</span>
      </span>
    </Link>
  );
}

function TaskNote({ items }: { items: Summary["openItems"] }) {
  const rest = items.length - TASKS_SHOWN;
  return (
    <section aria-label="งานที่ค้าง" className="note-paper bg-card px-3 pb-2 text-card-foreground shadow-paper">
      <h2 className="text-base font-bold">
        <Link href="/lists" className={cn("flex min-h-11 items-center justify-between rounded-md", focus)}>
          งานที่ค้าง <ChevronRight className="size-5" aria-hidden />
        </Link>
      </h2>
      {items.length === 0 ? (
        <p className="pb-3 text-sm">ไม่มีงานค้าง เก่งมาก ✨</p>
      ) : (
        <ul>
          {items.slice(0, TASKS_SHOWN).map((i) => (
            <li key={i.id}>
              <form action={toggleItemAction}>
                <input type="hidden" name="id" value={i.id} />
                <input type="hidden" name="done" value="1" />
                <TaskButton text={i.text} />
              </form>
            </li>
          ))}
        </ul>
      )}
      {rest > 0 && (
        <Link href="/lists" className={cn("flex min-h-11 items-center rounded-md text-sm font-semibold underline underline-offset-4 hover:decoration-2", focus)}>
          ดูงานที่เหลือ
        </Link>
      )}
    </section>
  );
}

/** ชั้นไม้: โหลเหรียญของแผนที่กำลังทำ + กระดาษบันทึกล่าสุด */
function Shelf({ plan, note }: { plan?: Summary["activePlans"][number]; note?: Summary["recentNotes"][number] }) {
  const total = plan?.milestones.length ?? 0;
  const done = plan?.milestones.filter((m) => m.done).length ?? 0;
  return (
    <div className="flex flex-col gap-6">
      <Link href="/plans" className={cn("block rounded-md", focus)}>
        <span className="flex flex-wrap items-end gap-x-2 px-1">
          <PlanJar done={done} total={total} />
          <span className="min-w-[4.5rem] flex-1 pb-2 text-sm leading-snug">
            <strong className="line-clamp-2 break-words">{plan ? plan.title : "แผนของเรา"}</strong>
            {plan ? (total ? `เสร็จ ${done}/${total}` : "ยังไม่มีขั้นตอน") : "เริ่มแผนแรก"}
          </span>
        </span>
        <WoodShelf />
      </Link>
      <Link href="/notes" className={cn("white-paper block rotate-2 bg-card px-3 py-2.5 text-sm leading-snug text-card-foreground shadow-paper-sm", focus)}>
        <strong>{note ? "บันทึกล่าสุด" : "บันทึก"}</strong>
        <span className="line-clamp-2 break-words">{note ? note.title || "ไม่มีชื่อ" : "เขียนเรื่องแรกของเรา"}</span>
      </Link>
    </div>
  );
}
