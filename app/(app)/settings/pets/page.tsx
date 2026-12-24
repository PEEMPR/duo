import { eq } from "drizzle-orm";
import { Check } from "lucide-react";
import { setCharacterAction, updatePetSettingsAction } from "@/app/actions";
import { DrawerPage, FormMessage, Paper } from "@/components/settings/drawer-page";
import { SwitchRow } from "@/components/settings/switch-row";
import { SubmitButton } from "@/components/submit-button";
import { CHARACTERS } from "@/lib/characters";
import { getCouple } from "@/lib/core";
import { users } from "@/lib/db/schema";
import { db, requireActor } from "@/lib/server";
import { cn } from "@/lib/utils";

export default async function PetSettingsPage({ searchParams }: { searchParams: Promise<{ pet?: string }> }) {
  const { actor, user } = await requireActor();
  const sp = await searchParams;
  const [couple, me] = await Promise.all([
    getCouple(db(), actor),
    db().select({ character: users.character, petCorner: users.petCorner, petRest: users.petRest }).from(users).where(eq(users.id, user.id)).get(),
  ]);

  return (
    <DrawerPage title="ตัวละครและน้อง" description={`ตัวที่ไปโผล่บนจอของ ${couple.partner?.name ?? "อีกฝ่าย"}`}>
      <Paper>
        <div>
          <h2 className="text-base font-bold break-words">ตัวแทนของ {user.name}</h2>
          <p className="text-sm text-muted-foreground">ใช้เป็นไอคอนในแจ้งเตือนด้วย</p>
        </div>
        <form action={setCharacterAction} className="grid grid-cols-6 gap-2">
          {CHARACTERS.map((c, i) => {
            const active = me?.character === c.id;
            return (
              <button
                key={c.id}
                name="character"
                value={c.id}
                aria-pressed={active}
                className={cn(
                  "relative flex min-w-0 flex-col items-center gap-1 rounded-xl border-2 border-transparent bg-muted px-1 py-2 text-sm font-semibold outline-none hover:border-input focus-visible:ring-[3px] focus-visible:ring-ring",
                  i < 3 ? "col-span-2" : "col-span-3",
                  active && "note-paper border-foreground bg-card text-card-foreground hover:border-foreground",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/characters/${c.id}.svg`} alt="" className="size-20 max-w-full" />
                <span className="max-w-full break-words">{c.name}</span>
                {active && <Check className="absolute top-1 right-1 size-4" aria-hidden />}
              </button>
            );
          })}
        </form>
      </Paper>

      <Paper note>
        <form action={updatePetSettingsAction} className="flex flex-col gap-3">
          <FormMessage success={sp.pet === "1" ? "บันทึกแล้ว" : null} />
          <SwitchRow name="petCorner" label="น้องคอยบอกเรื่องใหม่" hint="มีจุดที่ปุ่มกลับหน้าแรก และน้องนั่งในตู้เมนูบนจอคอม" defaultChecked={me?.petCorner ?? true} />
          <SwitchRow name="petRest" label="โหมดพัก ตอนเดินทางหรือป่วย" hint="น้องไม่เศร้าถ้าไม่ได้เช็กอินหลายวัน" defaultChecked={me?.petRest ?? false} />
          <SubmitButton>บันทึก</SubmitButton>
        </form>
      </Paper>
    </DrawerPage>
  );
}
