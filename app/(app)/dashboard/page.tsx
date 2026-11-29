import Link from "next/link";
import { ArrowRight, CheckCircle2, Circle, Flame, HeartPulse, NotebookPen, Target } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { moodEmoji } from "@/components/mood";
import { toggleItemAction } from "@/app/actions";
import { getRoomState, getSummary } from "@/lib/core";
import { RoomClient } from "@/components/pet/room-client";
import { db, requireActor } from "@/lib/server";
import { DEFAULT_TZ, daysBetween, formatDateTh, todayIn } from "@/lib/time";
import { listAgendaPage } from "@/lib/core/agenda";
import { AgendaCard } from "@/components/agenda/agenda-card";

export default async function Dashboard() {
  const { actor } = await requireActor();
  // ห้องของน้องอยู่บนสุดของหน้าภาพรวม (หน้าแรก) — ระบบน้องมีปัญหาก็ยังเปิดภาพรวมได้
  const tz = actor.tz || DEFAULT_TZ;
  const [s, room, agenda] = await Promise.all([
    getSummary(db(), actor, { agenda: false }),
    getRoomState(db(), actor).catch(() => null),
    // หน้าแรกของ "กิจกรรมของเรา" (ตัวกรองเริ่มต้น = ตั้งแต่วันนี้) — พังก็ไม่ให้ทั้งหน้าล้ม (การ์ดจะโหลดเองฝั่ง client)
    listAgendaPage(db(), actor, { from: todayIn(tz), order: "asc" }).catch(() => null),
  ]);
  const together = s.couple.anniversary ? daysBetween(s.couple.anniversary, s.today) : null;

  return (
    <div className="flex flex-col gap-5">
      {room && (
        <section aria-label="ห้องของน้อง" className="mx-auto w-full max-w-[480px]">
          <RoomClient initial={room} tz={actor.tz || DEFAULT_TZ} />
        </section>
      )}
      <div>
        <p className="text-sm text-muted-foreground">{formatDateTh(s.today, { weekday: "long", day: "numeric", month: "long" })}</p>
        <h1 className="text-2xl font-semibold tracking-tight">
          สวัสดี {s.couple.me.name}
          {s.couple.partner ? ` & ${s.couple.partner.name}` : ""} 💕
        </h1>
        {together !== null && together >= 0 && <p className="mt-1 text-sm text-muted-foreground">อยู่ด้วยกันมา {together.toLocaleString("th-TH")} วันแล้ว</p>}
        {!s.couple.partner && (
          <p className="mt-2 text-sm">
            ยังไม่มีอีกฝ่ายในพื้นที่นี้ —{" "}
            <Link href="/settings" className="text-primary underline-offset-4 hover:underline">ส่งโค้ดเชิญ</Link>
          </p>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2 [&>*]:min-w-0">
        <Card>
          <CardHeader>
            <CardTitle><HeartPulse className="size-4 text-primary" /> เช็กอินวันนี้</CardTitle>
            <Badge variant="secondary"><Flame className="text-orange-500" /> {s.checkin.streak} วัน</Badge>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <Status label="คุณ" done={s.checkin.doneByMe} />
              <Status label={s.couple.partner?.name ?? "อีกฝ่าย"} done={s.checkin.doneByPartner} />
            </div>
            {s.checkin.partnerToday?.need && (
              <p className="rounded-lg bg-accent px-3 py-2 text-sm">
                <span className="font-medium">{s.couple.partner?.name} อยากได้:</span> {s.checkin.partnerToday.need}
              </p>
            )}
            <div className="flex items-end justify-between gap-1">
              {s.checkin.moods.map((m) => (
                <div key={m.date} className="flex flex-1 flex-col items-center gap-1 text-xs text-muted-foreground">
                  <span className="text-lg leading-none">{moodEmoji(m.mine)}</span>
                  <span className="text-lg leading-none">{moodEmoji(m.partner)}</span>
                  <span>{formatDateTh(m.date, { weekday: "narrow" })}</span>
                </div>
              ))}
            </div>
            {!s.checkin.doneByMe && <Button asChild><Link href="/checkin">เช็กอินเลย</Link></Button>}
          </CardContent>
        </Card>

        <AgendaCard initial={agenda} today={s.today} tz={tz} />

        <Card>
          <CardHeader>
            <CardTitle><CheckCircle2 className="size-4 text-primary" /> งานที่ค้าง</CardTitle>
            <Link href="/lists" className="text-muted-foreground hover:text-foreground"><ArrowRight className="size-4" /></Link>
          </CardHeader>
          <CardContent>
            {s.openItems.length === 0 ? (
              <Empty text="ไม่มีงานค้าง เยี่ยมมาก ✨" />
            ) : (
              <ul className="flex flex-col gap-1">
                {s.openItems.map((i) => (
                  <li key={i.id} className="flex items-center gap-2 text-sm">
                    <form action={toggleItemAction}>
                      <input type="hidden" name="id" value={i.id} />
                      <input type="hidden" name="done" value="1" />
                      <button className="flex text-muted-foreground hover:text-primary" aria-label="ทำเสร็จแล้ว"><Circle className="size-4" /></button>
                    </form>
                    <span className="truncate">{i.text}</span>
                    <Badge variant="outline" className="ml-auto">{i.listName}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle><Target className="size-4 text-primary" /> แผนของเรา</CardTitle>
            <Link href="/plans" className="text-muted-foreground hover:text-foreground"><ArrowRight className="size-4" /></Link>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {s.activePlans.length === 0 ? (
              <Empty text="ยังไม่มีแผน เริ่มจากทริปถัดไปก็ได้" href="/plans" cta="สร้างแผน" />
            ) : (
              s.activePlans.map((p) => {
                const done = p.milestones.filter((m) => m.done).length;
                const pct = p.milestones.length ? (done / p.milestones.length) * 100 : 0;
                return (
                  <div key={p.id} className="flex flex-col gap-1.5 text-sm">
                    <div className="flex justify-between gap-2">
                      <span className="truncate font-medium">{p.title}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">{done}/{p.milestones.length}</span>
                    </div>
                    <Progress value={pct} />
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      {s.recentNotes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle><NotebookPen className="size-4 text-primary" /> บันทึกล่าสุด</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {s.recentNotes.map((n) => (
              <Button key={n.id} asChild variant="secondary" size="sm"><Link href={`/notes/${n.id}`}>{n.title}</Link></Button>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Status({ label, done }: { label: string; done: boolean }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border px-3 py-2">
      {done ? <CheckCircle2 className="size-4 text-emerald-600" /> : <Circle className="size-4 text-muted-foreground" />}
      <span className="truncate">{label}</span>
      <span className="ml-auto text-xs text-muted-foreground">{done ? "แล้ว" : "ยัง"}</span>
    </div>
  );
}

function Empty({ text, href, cta }: { text: string; href?: string; cta?: string }) {
  return (
    <div className="flex flex-col items-start gap-2 text-sm text-muted-foreground">
      {text}
      {href && cta && <Button asChild size="sm" variant="outline"><Link href={href}>{cta}</Link></Button>}
    </div>
  );
}
