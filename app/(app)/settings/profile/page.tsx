import { changeEmailAction, updateBirthdayAction, updateNameAction } from "@/app/actions";
import { DrawerPage, FormMessage, Paper } from "@/components/settings/drawer-page";
import { SwitchRow } from "@/components/settings/switch-row";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { EmailChangeError } from "@/lib/auth";
import { getCouple, getMyBirthday } from "@/lib/core";
import { appTz, db, requireActor } from "@/lib/server";
import { todayIn } from "@/lib/time";

const EMAIL_ERR_TEXT: Record<EmailChangeError, string> = {
  format: "รูปแบบอีเมลไม่ถูกต้อง",
  pw: "รหัสผ่านไม่ถูกต้อง",
  same: "นี่คืออีเมลที่ใช้อยู่แล้ว",
  taken: "อีเมลนี้มีคนใช้แล้ว",
  fail: "เปลี่ยนอีเมลไม่สำเร็จ ลองใหม่อีกครั้ง",
};

const BDAY_ERR_TEXT: Record<string, string> = {
  invalid: "วันเกิดไม่ถูกต้อง",
  future: "วันเกิดต้องไม่อยู่ในอนาคต",
  fail: "บันทึกวันเกิดไม่สำเร็จ ลองใหม่อีกครั้ง",
};

export default async function ProfileSettingsPage({ searchParams }: { searchParams: Promise<{ emailErr?: string; email?: string; bdayErr?: string; bday?: string }> }) {
  const { actor, user } = await requireActor();
  const sp = await searchParams;
  const emailErr = Object.hasOwn(EMAIL_ERR_TEXT, sp.emailErr ?? "") ? EMAIL_ERR_TEXT[sp.emailErr as EmailChangeError] : null;
  const bdayErr = Object.hasOwn(BDAY_ERR_TEXT, sp.bdayErr ?? "") ? BDAY_ERR_TEXT[sp.bdayErr as string] : null;
  const [myBday, couple] = await Promise.all([getMyBirthday(db(), user.id), getCouple(db(), actor)]);

  return (
    <DrawerPage title={`โปรไฟล์ของ ${user.name}`} description={`${couple.partner?.name ?? "อีกฝ่าย"} เห็นชื่อนี้ในแอป แจ้งเตือน และใน Claude`}>
      <Paper>
        <form action={updateNameAction} className="flex flex-col gap-2">
          <Label htmlFor="displayName">ชื่อเล่น</Label>
          <div className="flex flex-wrap gap-2">
            <Input id="displayName" name="displayName" defaultValue={user.name} maxLength={40} required autoComplete="nickname" className="flex-1 basis-36" />
            <SubmitButton className="ml-auto">
              บันทึก<span className="sr-only">ชื่อ</span>
            </SubmitButton>
          </div>
        </form>
      </Paper>

      <Paper note>
        <form action={updateBirthdayAction} className="flex flex-col gap-2">
          <FormMessage error={bdayErr} success={sp.bday ? "บันทึกวันเกิดแล้ว" : null} />
          <Label htmlFor="birthday">วันเกิด</Label>
          <div className="flex flex-wrap gap-2">
            <Input id="birthday" name="birthday" type="date" defaultValue={myBday.birthday ?? ""} max={todayIn(appTz())} autoComplete="bday" className="flex-1 basis-36" />
            <SubmitButton className="ml-auto">
              บันทึก<span className="sr-only">วันเกิด</span>
            </SubmitButton>
          </div>
          <SwitchRow name="showBirthday" label="โชว์วันเกิดในปฏิทิน" hint="ปิดแล้วจะไม่มีใครเห็น รวมถึงตัวเอง และไม่มีแจ้งเตือน" defaultChecked={myBday.show} />
          <p className="text-sm">เว้นว่างแล้วบันทึก จะเป็นการล้างวันเกิด</p>
        </form>
      </Paper>

      <Paper>
        <div>
          <h2 className="text-base font-bold">เปลี่ยนอีเมล</h2>
          <p className="text-sm break-all text-muted-foreground">ตอนนี้ล็อกอินด้วย {user.email}</p>
        </div>
        <form action={changeEmailAction} className="flex flex-col gap-3">
          <FormMessage error={emailErr} success={sp.email ? "เปลี่ยนอีเมลแล้ว" : null} />
          <div className="flex flex-col gap-1">
            <Label htmlFor="newEmail">อีเมลใหม่</Label>
            <Input id="newEmail" name="newEmail" type="email" required maxLength={254} autoComplete="email" placeholder="name@example.com" />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="currentPassword">รหัสผ่านปัจจุบัน</Label>
            <Input id="currentPassword" name="currentPassword" type="password" required autoComplete="current-password" placeholder="ใส่เพื่อยืนยัน" />
          </div>
          <SubmitButton>เปลี่ยนอีเมล</SubmitButton>
        </form>
      </Paper>
    </DrawerPage>
  );
}
