import { Check } from "lucide-react";
import { createEventAction } from "@/app/actions";
import { KeepDraft } from "@/components/calendar/keep-draft";
import { EventDateStrip } from "@/components/calendar/event-date-strip";
import { PageHeader } from "@/components/page-header";
import { ReminderSelect } from "@/components/reminder-select";
import { RoomPage } from "@/components/room-page";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EVENT_ERRORS } from "@/lib/core";
import { REMINDER_ERRORS } from "@/lib/reminders";
import { appTz, requireActor } from "@/lib/server";
import { todayIn } from "@/lib/time";

const KNOWN_ERRORS: ReadonlySet<string> = new Set([...Object.values(EVENT_ERRORS), ...Object.values(REMINDER_ERRORS)]);
const FALLBACK_ERROR = "บันทึกนัดไม่สำเร็จ ลองใหม่อีกครั้ง";

function validYmd(v?: string) {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const y = Number(v.slice(0, 4));
  if (y < 1900 || y > 2999) return false;
  const t = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === v;
}

export default async function NewEventPage({ searchParams }: { searchParams: Promise<{ d?: string; err?: string }> }) {
  const { actor } = await requireActor();
  const sp = await searchParams;
  const selected = validYmd(sp.d) ? sp.d! : todayIn(actor.tz);

  return (
    // ฟอร์มครอบทั้งหน้า: ปุ่มบนพื้นไม้จึงยังรู้สถานะกำลังบันทึก
    <form id="cal-form" action={createEventAction}>
      <KeepDraft restore={!!sp.err} />
      <RoomPage
        floor={
          <SubmitButton size="lg" className="w-full">
            <Check aria-hidden /> จดลงปฏิทิน
          </SubmitButton>
        }
      >
        <PageHeader back={{ href: `/calendar?d=${selected}`, label: "กลับปฏิทิน" }} title="จดนัดใหม่" description="ลงปฏิทินของเราทั้งคู่" />
        <div className="rounded-lg bg-card text-card-foreground shadow-paper">
          <EventDateStrip defaultDate={selected} />
          <div className="flex flex-col gap-3 p-4">
            {sp.err && <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{KNOWN_ERRORS.has(sp.err) ? sp.err : FALLBACK_ERROR}</p>}
            <div className="flex flex-col gap-1"><Label htmlFor="title">ชื่อนัด</Label><Input id="title" name="title" required placeholder="เช่น ดินเนอร์ครบรอบ" /></div>
            <div className="grid grid-cols-[1.3fr_1fr] gap-2.5 [&>*]:min-w-0">
              <div className="flex flex-col gap-1"><Label htmlFor="date">วันเริ่ม</Label><Input id="date" name="date" type="date" defaultValue={selected} required /></div>
              <div className="flex flex-col gap-1"><Label htmlFor="time">เวลาเริ่ม</Label><Input id="time" name="time" type="time" /></div>
              <div className="flex flex-col gap-1"><Label htmlFor="endDate">วันสิ้นสุด</Label><Input id="endDate" name="endDate" type="date" /></div>
              <div className="flex flex-col gap-1"><Label htmlFor="endTime">เวลาสิ้นสุด</Label><Input id="endTime" name="endTime" type="time" /></div>
            </div>
            <p className="text-sm text-muted-foreground">ไม่ใส่วันสิ้นสุด นัดจะจบในวันเดียว ไม่ใส่เวลาเลย นัดจะเป็นทั้งวัน</p>
            <ReminderSelect tz={appTz()} defaultDate={selected} />
            <div className="flex flex-col gap-1"><Label htmlFor="location">สถานที่</Label><Input id="location" name="location" placeholder="เช่น ร้านริมน้ำ" /></div>
            <div className="flex flex-col gap-1"><Label htmlFor="description">รายละเอียด</Label><Textarea id="description" name="description" placeholder="เช่น แต่งตัวธีมแดง" /></div>
          </div>
        </div>
      </RoomPage>
    </form>
  );
}
