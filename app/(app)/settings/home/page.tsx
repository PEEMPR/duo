import { RefreshCw } from "lucide-react";
import { regenerateInviteAction, updateCoupleAction } from "@/app/actions";
import { MoodFace } from "@/components/pet/pet-sprite";
import { CopyButton } from "@/components/settings/copy-button";
import { DrawerPage, Paper } from "@/components/settings/drawer-page";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getCouple } from "@/lib/core";
import { getCharacters } from "@/lib/core/characters";
import { db, requireActor } from "@/lib/server";

export default async function HomeSettingsPage() {
  const { actor, user } = await requireActor();
  const [couple, characters] = await Promise.all([getCouple(db(), actor), getCharacters(db(), actor)]);

  return (
    <DrawerPage title="พื้นที่ของเรา" description="เปลี่ยนแล้วเห็นเหมือนกันทั้งคู่">
      <Paper>
        <form action={updateCoupleAction} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1"><Label htmlFor="name">ชื่อพื้นที่</Label><Input id="name" name="name" defaultValue={couple.name} /></div>
          <div className="flex flex-col gap-1"><Label htmlFor="anniversary">วันครบรอบ</Label><Input id="anniversary" name="anniversary" type="date" defaultValue={couple.anniversary ?? ""} /></div>
          <SubmitButton>บันทึก</SubmitButton>
        </form>
      </Paper>

      <Paper note>
        {couple.partner ? (
          <h2 className="text-base font-bold">สมาชิก ครบ 2 คนแล้ว</h2>
        ) : (
          <>
            <div>
              <h2 className="text-base font-bold">ชวนอีกคนเข้าบ้าน</h2>
              <p className="text-sm text-muted-foreground">ส่งโค้ดนี้ให้เขา ใส่หลังสมัครสมาชิก</p>
            </div>
            <code className="block min-h-11 min-w-0 rounded-xl bg-muted px-3 py-2 text-center font-mono text-xl font-bold tracking-widest break-all">{couple.inviteCode}</code>
            <div className="grid grid-cols-2 gap-2">
              <CopyButton text={couple.inviteCode} what="โค้ดเชิญ" className="h-auto min-h-11 w-full min-w-0 whitespace-normal" />
              <form action={regenerateInviteAction} className="min-w-0">
                <SubmitButton variant="outline" aria-label="สร้างโค้ดใหม่" className="h-auto min-h-11 w-full whitespace-normal">
                  <RefreshCw aria-hidden /> สร้างใหม่
                </SubmitButton>
              </form>
            </div>
          </>
        )}
        <ul className="flex flex-col gap-2">
          {couple.members.map((m) => (
            <li key={m.id} className="flex min-w-0 items-center gap-3">
              <MoodFace character={m.id === user.id ? characters.me : (characters.partner?.character ?? null)} mood={4} size={44} className="shrink-0" />
              <span className="min-w-0 break-words">
                <span className="block font-semibold">{m.name}</span>
                <span className="block text-sm break-all text-muted-foreground">{m.email}</span>
              </span>
            </li>
          ))}
        </ul>
      </Paper>
    </DrawerPage>
  );
}
