import { EyeOff } from "lucide-react";
import { FloorPets } from "@/components/checkin/floor-pets";
import { moodLabel } from "@/components/mood";
import { PageHeader } from "@/components/page-header";
import { MoodFace } from "@/components/pet/pet-sprite";
import { RoomPage } from "@/components/room-page";
import { checkinStreak, getCheckins, getCouple } from "@/lib/core";
import { getCharacters } from "@/lib/core/characters";
import { db, requireActor } from "@/lib/server";
import { formatDateTh } from "@/lib/time";
import { cn } from "@/lib/utils";

const STAR = "M12 3l2.7 6 6.3.6-4.8 4.2 1.5 6.2-5.7-3.4L6.3 20l1.5-6.2L3 9.6 9.3 9z";

/** หน้าน้องตามอารมณ์ · ยังไม่มีข้อมูล = วงกลมประ */
function Face({ character, mood, name, hidden }: { character: string | null; mood?: number; name: string; hidden?: boolean }) {
  if (mood) return <MoodFace character={character} mood={mood} size={36} title={`${name} ${moodLabel(mood)}`} className="shrink-0" />;
  return (
    <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full", !hidden && "border-2 border-dashed border-input")}>
      {hidden ? <EyeOff className="size-5 text-muted-foreground" aria-hidden /> : <span className="sr-only">{name} ยังไม่เช็กอิน</span>}
    </span>
  );
}

export default async function CheckinHistoryPage() {
  const { actor } = await requireActor();
  const [{ today, days }, streak, couple, characters] = await Promise.all([
    getCheckins(db(), actor, 14),
    checkinStreak(db(), actor),
    getCouple(db(), actor),
    getCharacters(db(), actor),
  ]);
  const partnerName = couple.partner?.name ?? "อีกฝ่าย";
  // เก่าไปใหม่ · ครบ = เช็กอินทั้งคู่ (partnerHidden = เรายังไม่ตอบ จึงยังไม่ครบ)
  const week = days.slice(0, 7).reverse().map((d) => ({ date: d.date, full: !!d.mine && !!d.partner }));
  const fullDays = week.filter((d) => d.full).length;

  return (
    <RoomPage floor={<FloorPets me={characters.me} partner={characters.partner} />}>
      <div className="mx-auto flex max-w-md flex-col gap-5">
        <div className="-mb-5">
          <PageHeader back={{ href: "/checkin", label: "กลับหน้าเช็กอิน" }} title="14 วันที่ผ่านมา" description={streak ? `เช็กอินต่อเนื่องมา ${streak} วัน` : "เริ่มนับวันแรกกัน"} />
        </div>

        <section className="note-paper bg-card px-3 py-3 text-card-foreground shadow-paper">
          <h2 className="text-base font-bold">{fullDays === 7 ? "7 วันนี้ครบทั้งคู่ทุกวัน" : `ครบทั้งคู่ ${fullDays} จาก 7 วัน`}</h2>
          <ol className="mt-2 grid grid-cols-7 text-center text-sm">
            {week.map((d) => (
              <li key={d.date} className="flex min-w-0 flex-col items-center gap-1">
                <svg viewBox="0 0 24 24" className="size-6" fill={d.full ? "#f6c42f" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden focusable="false">
                  <path d={STAR} />
                </svg>
                <span>{formatDateTh(d.date, { day: "numeric" })}</span>
                <span className="sr-only">{d.full ? "ครบทั้งคู่" : "ยังไม่ครบ"}</span>
              </li>
            ))}
          </ol>
        </section>

        <ul className="divide-y rounded-md bg-card px-3 text-card-foreground shadow-paper">
          {days.map((d) => {
            const lines = [
              { who: "เรา", row: d.mine },
              { who: partnerName, row: d.partner },
            ].flatMap(({ who, row }) => [
              ...(row?.need ? [{ head: `${who} อยากได้`, text: row.need }] : []),
              ...(row?.gratitude ? [{ head: `${who} ขอบคุณ`, text: row.gratitude }] : []),
            ]);
            return (
              <li key={d.date} className="flex items-center gap-2 py-3 text-sm">
                <span className="w-13 shrink-0 font-semibold whitespace-nowrap">{formatDateTh(d.date)}</span>
                <span className="flex shrink-0 gap-1">
                  {couple.partner && <Face character={characters.partner?.character ?? null} mood={d.partner?.mood} name={partnerName} hidden={d.partnerHidden} />}
                  <Face character={characters.me} mood={d.mine?.mood} name="เรา" />
                </span>
                <div className="min-w-0 flex-1 break-words">
                  {d.partnerHidden ? (
                    <p>{d.date === today ? `${partnerName} ตอบแล้ว เช็กอินเพื่อดู` : `${partnerName} เช็กอินไว้`}</p>
                  ) : lines.length ? (
                    lines.map((l) => (
                      <p key={l.head}>
                        <strong>{l.head}</strong> {l.text}
                      </p>
                    ))
                  ) : (
                    <p className="text-muted-foreground">{d.mine || d.partner ? "ไม่ได้เขียนอะไรไว้" : "ไม่ได้เช็กอิน"}</p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </RoomPage>
  );
}
