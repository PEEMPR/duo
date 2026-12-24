import { redirect } from "next/navigation";
import { Heart, KeyRound } from "lucide-react";
import { Planks } from "@/components/home/planks";
import { ActionForm } from "@/components/auth-form";
import { CardboardBox } from "@/components/auth/box";
import { PetSprite } from "@/components/pet/pet-sprite";
import { createCoupleAction, joinCoupleAction } from "@/app/actions";
import { requireUser } from "@/lib/server";

// ทุกหน้าอ่าน cookie/ข้อมูลสด ห้าม prerender
export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const user = await requireUser();
  if (user.coupleId) redirect("/dashboard");
  return (
    <main className="flex min-h-dvh flex-col bg-background">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-5 pt-[max(2rem,env(safe-area-inset-top))] pb-8 md:max-w-3xl md:pt-12">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold break-words">สวัสดี {user.name} 👋</h1>
          <p className="mt-1 text-sm break-words">สร้างพื้นที่ของคู่คุณ หรือเข้าร่วมด้วยโค้ดเชิญจากอีกฝ่าย</p>
        </div>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <section className="white-paper flex min-w-0 flex-col gap-4 rounded-2xl bg-card p-5 text-card-foreground shadow-paper">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold"><Heart className="size-4 fill-pop text-pop" aria-hidden /> สร้างพื้นที่ใหม่</h2>
              <p className="text-sm text-muted-foreground">แล้วส่งโค้ดเชิญให้แฟนเข้าร่วม</p>
            </div>
            <ActionForm
              action={createCoupleAction}
              submit="สร้างพื้นที่"
              fields={[
                { name: "name", label: "ชื่อพื้นที่", placeholder: "เช่น ME & You" },
                { name: "anniversary", label: "วันครบรอบ (ไม่บังคับ)", type: "date", required: false },
              ]}
            />
          </section>
          <section className="note-paper flex min-w-0 flex-col gap-4 rounded-2xl bg-card p-5 text-card-foreground shadow-paper">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-lg font-bold">เข้าร่วมด้วยโค้ดเชิญ</h2>
                <p className="text-sm text-muted-foreground">ขอจากหน้า ตั้งค่า ของอีกฝ่าย</p>
              </div>
              <KeyRound className="size-7 shrink-0 text-pop" aria-hidden />
            </div>
            <ActionForm action={joinCoupleAction} submit="เข้าร่วม" fields={[{ name: "code", label: "โค้ดเชิญ", placeholder: "ABCD2345" }]} />
          </section>
        </div>
      </div>
      <section className="on-floor relative border-t-[12px] border-trim bg-floor pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <Planks />
        <div className="relative flex items-end justify-between gap-4 px-6 pt-6">
          <PetSprite character="dog" mood="happy" pose="stand" size={104} />
          <CardboardBox />
          <PetSprite character="cat" mood="happy" pose="stand" size={104} flip />
        </div>
      </section>
    </main>
  );
}
