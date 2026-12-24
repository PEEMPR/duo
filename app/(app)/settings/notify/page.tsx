import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { updateNotifyPrefsAction } from "@/app/actions";
import { PushSetup } from "@/components/push-setup";
import { DrawerPage, Paper } from "@/components/settings/drawer-page";
import { SwitchRow } from "@/components/settings/switch-row";
import { SubmitButton } from "@/components/submit-button";
import { getCouple } from "@/lib/core";
import { users } from "@/lib/db/schema";
import { NOTIFY_KINDS, parsePrefs, REMINDER_TIMES } from "@/lib/notify";
import { db, requireActor } from "@/lib/server";

export default async function NotifySettingsPage() {
  const { actor, user } = await requireActor();
  const [couple, me] = await Promise.all([
    getCouple(db(), actor),
    db().select({ prefs: users.notifyPrefs, reminderAt: users.checkinReminderTime }).from(users).where(eq(users.id, user.id)).get(),
  ]);
  const prefs = parsePrefs(me?.prefs);
  const vapidPublicKey = (env as { VAPID_PUBLIC_KEY?: string }).VAPID_PUBLIC_KEY ?? null;
  const partnerName = couple.partner?.name ?? "อีกฝ่าย";

  return (
    <DrawerPage title="การแจ้งเตือน" description="ช่วง 23:00 ถึง 07:00 จะเก็บไว้ส่งตอนเช้า">
      <Paper note>
        <PushSetup vapidPublicKey={vapidPublicKey} />
        <p className="text-sm text-muted-foreground">ต้องเปิดแยกในแต่ละเครื่อง และไม่โชว์เนื้อหาเช็กอินบนหน้าล็อก</p>
      </Paper>

      <Paper>
        <form action={updateNotifyPrefsAction} className="flex flex-col gap-2">
          {NOTIFY_KINDS.map((k) => (
            <SwitchRow key={k.id} name={k.id} label={k.label.replace("อีกฝ่าย", couple.partner ? ` ${partnerName} ` : partnerName).trim()} defaultChecked={prefs[k.id]} />
          ))}
          <fieldset className="min-w-0">
            <legend className="mb-1 text-sm font-semibold">เตือนเช็กอินเวลา</legend>
            <div className="grid grid-cols-2 gap-2 min-[360px]:grid-cols-4">
              {REMINDER_TIMES.map((t) => (
                <label key={t} className="relative min-w-0 cursor-pointer">
                  <input type="radio" name="reminderTime" value={t} defaultChecked={me?.reminderAt === t} className="peer sr-only" />
                  <span className="flex min-h-11 items-center justify-center rounded-xl bg-muted text-sm font-semibold peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring">
                    {t}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <SubmitButton className="mt-2">บันทึกการตั้งค่า</SubmitButton>
        </form>
      </Paper>
    </DrawerPage>
  );
}
