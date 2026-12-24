import { cookies } from "next/headers";
import { updateThemeAction } from "@/app/actions";
import { FontSizePicker } from "@/components/font-size-picker";
import { Planks } from "@/components/home/planks";
import { PageHeader } from "@/components/page-header";
import { PetSprite } from "@/components/pet/pet-sprite";
import { getCouple } from "@/lib/core";
import { getCharacters } from "@/lib/core/characters";
import { FONT_COOKIE, parseFontScale } from "@/lib/font-scale";
import { db, requireActor } from "@/lib/server";
import { THEMES } from "@/lib/themes";
import { formatDateTh, todayIn } from "@/lib/time";
import { cn } from "@/lib/utils";

export default async function LookSettingsPage() {
  const { actor } = await requireActor();
  const [couple, characters, jar] = await Promise.all([getCouple(db(), actor), getCharacters(db(), actor), cookies()]);
  const fontScale = parseFontScale(jar.get(FONT_COOKIE)?.value);

  return (
    <div data-room-home className="flex min-h-dvh flex-col">
      <div className="mx-auto w-full max-w-md px-4 pt-[max(1rem,env(safe-area-inset-top))] md:max-w-2xl md:px-8 md:pt-8">
        <PageHeader back={{ href: "/settings", label: "กลับหน้าตั้งค่า" }} title="สีบ้านและตัวอักษร" description="เปลี่ยนสีแล้วเห็นเหมือนกันทั้งคู่" />
        {/* ตัวอย่างห้อง: ปฏิทินวันนี้กับหน้าต่างผ้าม่าน */}
        <div aria-hidden className="flex items-start justify-between px-4 pb-2">
          <div className="w-20 overflow-hidden rounded-md bg-card text-center text-card-foreground shadow-paper-sm">
            <span className="block h-5 bg-pop" />
            <span className="block py-2 text-2xl font-bold">{formatDateTh(todayIn(actor.tz), { day: "numeric" })}</span>
          </div>
          <div className="flex h-28 w-28 justify-between rounded-lg border-6 border-trim bg-note">
            <span className="w-[46%] rounded-br-3xl bg-pop" />
            <span className="w-[46%] rounded-bl-3xl bg-pop" />
          </div>
        </div>
      </div>
      <div aria-hidden className="relative border-t-10 border-trim bg-floor pt-4 pb-10">
        <Planks />
        <span className="absolute bottom-8 left-1/2 h-10 w-72 max-w-[85%] -translate-x-1/2 rounded-[50%] bg-pop" />
        <div className="relative -mt-20 flex items-end justify-center gap-3">
          {characters.partner && <PetSprite character={characters.partner.character} mood="happy" pose="stand" size={104} />}
          <PetSprite character={characters.me} mood="happy" pose="stand" size={104} flip />
        </div>
      </div>

      <div className="relative -mt-4 flex-1 rounded-t-3xl bg-card text-card-foreground">
        <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] md:max-w-2xl md:px-8">
          <section className="flex flex-col gap-2">
            <h2 className="text-base font-bold">สีบ้าน</h2>
            <form action={updateThemeAction} className="grid grid-cols-3 gap-2">
              {THEMES.map((t) => {
                const active = couple.theme === t.id;
                const [wall, floor, rug] = t.swatch;
                return (
                  <button
                    key={t.id}
                    name="theme"
                    value={t.id}
                    aria-pressed={active}
                    className={cn(
                      "flex min-w-0 flex-col items-center gap-1 rounded-xl border-2 border-transparent p-1.5 text-sm font-semibold outline-none hover:border-input focus-visible:ring-[3px] focus-visible:ring-ring",
                      active && "border-foreground hover:border-foreground",
                    )}
                  >
                    <svg viewBox="0 0 80 40" className="w-full rounded-md" aria-hidden focusable="false">
                      <rect width="80" height="24" fill={wall} />
                      <rect y="24" width="80" height="16" fill={floor} />
                      <ellipse cx="40" cy="33" rx="19" ry="5" fill={rug} />
                    </svg>
                    <span className="max-w-full break-words">{t.name}</span>
                  </button>
                );
              })}
            </form>
          </section>
          <section className="flex flex-col gap-2">
            <div>
              <h2 className="text-base font-bold">ขนาดตัวอักษร</h2>
              <p className="text-sm text-muted-foreground">จำเฉพาะเครื่องนี้</p>
            </div>
            <FontSizePicker initial={fontScale} />
            <p>วันศุกร์นี้ไปกินข้าวกันนะ</p>
          </section>
        </div>
      </div>
    </div>
  );
}
