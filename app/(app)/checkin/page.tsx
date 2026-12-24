import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { checkinAction } from "@/app/actions";
import { BigWindow } from "@/components/checkin/big-window";
import { CheckinFields } from "@/components/checkin/fields";
import { FloorPets } from "@/components/checkin/floor-pets";
import { skyAt } from "@/components/home/window-view";
import { moodLabel } from "@/components/mood";
import { PageHeader } from "@/components/page-header";
import { MoodFace } from "@/components/pet/pet-sprite";
import { RoomPage } from "@/components/room-page";
import { SubmitButton } from "@/components/submit-button";
import { checkinStreak, getCheckins, getCouple } from "@/lib/core";
import { getCharacters } from "@/lib/core/characters";
import { db, requireActor } from "@/lib/server";
import { DEFAULT_TZ, formatTime } from "@/lib/time";

const focus = "outline-none focus-visible:ring-[3px] focus-visible:ring-ring";

export default async function CheckinPage() {
  const { actor } = await requireActor();
  const [{ days }, streak, couple, characters] = await Promise.all([
    getCheckins(db(), actor, 14),
    checkinStreak(db(), actor),
    getCouple(db(), actor),
    getCharacters(db(), actor),
  ]);
  const today = days[0];
  const mine = today.mine;
  const theirs = today.partner;
  const partnerName = couple.partner?.name ?? "อีกฝ่าย";
  const hour = Number(formatTime(new Date().toISOString(), actor.tz || DEFAULT_TZ).slice(0, 2));
  const fields = <CheckinFields mine={mine} character={characters.me} myName={couple.me.name} partnerName={partnerName} />;

  return (
    // ครอบทั้งหน้าเพื่อให้ปุ่มบนพื้นไม้อยู่ในฟอร์มเดียวกัน
    <form action={checkinAction}>
      <RoomPage
        floor={
          mine ? (
            <FloorPets me={characters.me} partner={characters.partner} />
          ) : (
            <SubmitButton size="lg" className="w-full self-center">เช็กอินแล้วเปิดม่าน</SubmitButton>
          )
        }
      >
        <div className="mx-auto flex max-w-md flex-col gap-4">
          <div className="-mb-4">
            <PageHeader back={{ href: "/dashboard", label: "กลับหน้าแรก" }} title="เช็กอินวันนี้" description={streak ? `ต่อเนื่องมา ${streak} วัน` : "เริ่มนับวันแรกกัน"}>
              <Link href="/checkin/history" className={`flex min-h-11 items-center rounded-full bg-card px-4 text-sm font-semibold text-card-foreground hover:bg-accent ${focus}`}>
                14 วันก่อน
              </Link>
            </PageHeader>
          </div>

          <div className="relative">
            <BigWindow sky={skyAt(hour)} open={!!mine} />
            <div className="white-paper absolute top-1/2 left-1/2 flex w-[66%] -translate-x-1/2 -translate-y-1/2 flex-col items-center rounded-xl bg-card px-3 py-2.5 text-center text-sm leading-snug text-card-foreground">
              {!mine ? (
                <>
                  <strong className="line-clamp-2 max-w-full break-words">{today.partnerHidden ? `${partnerName} ตอบแล้ว` : "วันนี้เป็นยังไงบ้าง"}</strong>
                  <span className="line-clamp-3 max-w-full break-words">{today.partnerHidden ? "ตอบของเราก่อน แล้วม่านจะเปิด" : "ตอบแล้วม่านจะเปิด"}</span>
                </>
              ) : theirs ? (
                <>
                  <MoodFace character={characters.partner?.character ?? null} mood={theirs.mood} size={88} />
                  <strong className="line-clamp-2 max-w-full break-words">{partnerName}</strong>
                  <span>{moodLabel(theirs.mood)}</span>
                </>
              ) : couple.partner ? (
                <strong className="line-clamp-3 max-w-full break-words">รอ {partnerName} เช็กอินอยู่</strong>
              ) : (
                <>
                  <strong>เช็กอินแล้ว</strong>
                  <Link href="/settings/home" className={`flex min-h-11 items-center rounded-md underline underline-offset-4 ${focus}`}>
                    ชวนอีกฝ่ายมาดูด้วยกันได้ในตั้งค่า
                  </Link>
                </>
              )}
            </div>
          </div>

          {mine && theirs && (
            <section aria-label={`คำตอบของ ${partnerName}`} className="flex flex-col gap-2 rounded-md bg-card p-4 text-sm break-words whitespace-pre-wrap text-card-foreground shadow-paper">
              <p>พลังงาน {theirs.energy}/5</p>
              {theirs.need && <p><strong>{partnerName} อยากได้</strong> {theirs.need}</p>}
              {theirs.gratitude && <p><strong>{partnerName} ขอบคุณ</strong> {theirs.gratitude}</p>}
              {theirs.note && <p><strong>โน้ตของ {partnerName}</strong> {theirs.note}</p>}
            </section>
          )}

          {mine ? (
            <details className="group">
              <summary className={`flex min-h-11 cursor-pointer items-center rounded-md text-base font-semibold ${focus}`}>
                แก้คำตอบของเรา
                <ChevronDown className="ml-1 size-5 group-open:rotate-180" aria-hidden />
              </summary>
              <div className="flex flex-col gap-4 pt-2">
                {fields}
                <SubmitButton size="lg" className="w-full">บันทึกที่แก้</SubmitButton>
              </div>
            </details>
          ) : (
            fields
          )}
        </div>
      </RoomPage>
    </form>
  );
}
