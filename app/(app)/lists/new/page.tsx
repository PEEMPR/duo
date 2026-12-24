import { Check } from "lucide-react";
import { createListAction } from "@/app/actions";
import { KIND_META } from "@/components/list-kinds";
import { PageHeader } from "@/components/page-header";
import { RoomPage } from "@/components/room-page";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requireActor } from "@/lib/server";

export default async function NewListPage() {
  await requireActor();

  return (
    // ฟอร์มครอบทั้งหน้า: ปุ่มบนพื้นไม้จึงยังรู้สถานะกำลังบันทึก
    <form action={createListAction}>
      <RoomPage
        floor={
          <SubmitButton size="lg" className="w-full">
            <Check aria-hidden /> สร้างรายการ
          </SubmitButton>
        }
      >
        <PageHeader back={{ href: "/lists", label: "กลับไปหน้ารายการ" }} title="รายการใหม่" />
        <div className="flex flex-col gap-4 rounded-lg bg-card p-4 text-card-foreground shadow-paper">
          <div className="flex flex-col gap-1">
            <Label htmlFor="name">ชื่อรายการ</Label>
            <Input id="name" name="name" required maxLength={100} placeholder="เช่น ของใช้ในบ้าน" />
          </div>
          <fieldset className="min-w-0">
            <legend className="mb-2 text-sm font-semibold">ชนิด</legend>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(KIND_META).map(([k, { label, icon: Icon }]) => (
                <label key={k} className="relative flex min-w-0 cursor-pointer">
                  <input type="radio" name="kind" value={k} defaultChecked={k === "todo"} className="peer sr-only" />
                  <span className="flex min-h-12 w-full min-w-0 items-center gap-2 rounded-xl border-2 border-transparent bg-muted px-3 py-2 text-sm leading-tight break-words peer-checked:border-foreground peer-checked:font-semibold peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring">
                    <Icon className="size-5 shrink-0" aria-hidden />
                    <span className="min-w-0">{label}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </RoomPage>
    </form>
  );
}
