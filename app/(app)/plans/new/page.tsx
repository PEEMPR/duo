import { Check } from "lucide-react";
import { createPlanAction } from "@/app/actions";
import { PageHeader } from "@/components/page-header";
import { NewPlanJar } from "@/components/plans/new-plan-jar";
import { STATUS_OPTIONS } from "@/components/plans/status";
import { RoomPage } from "@/components/room-page";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { requireActor } from "@/lib/server";

export default async function NewPlanPage() {
  await requireActor();
  return (
    // ฟอร์มครอบทั้งหน้า: ปุ่มบนพื้นไม้จึงยังรู้สถานะกำลังบันทึก
    <form action={createPlanAction}>
      <RoomPage
        floor={
          <SubmitButton size="lg" className="w-full">
            <Check aria-hidden /> สร้างแผน
          </SubmitButton>
        }
      >
        <PageHeader back={{ href: "/plans", label: "กลับหน้าแผน" }} title="แผนใหม่" description="เริ่มจากโหลเปล่า แล้วค่อยเก็บเหรียญ" />
        <div className="flex flex-col gap-5">
          <NewPlanJar />
          <div className="flex flex-col gap-3 bg-card p-4 text-card-foreground shadow-paper">
            <div className="flex flex-col gap-1"><Label htmlFor="title">ชื่อแผน</Label><Input id="title" name="title" required maxLength={200} placeholder="เช่น ทริปเชียงใหม่ ปีใหม่" /></div>
            <div className="grid grid-cols-2 gap-2.5 [&>*]:min-w-0">
              <div className="flex flex-col gap-1"><Label htmlFor="targetDate">วันเป้าหมาย</Label><Input id="targetDate" name="targetDate" type="date" /></div>
              <div className="flex flex-col gap-1"><Label htmlFor="status">สถานะ</Label><Select id="status" name="status" defaultValue="planning" options={STATUS_OPTIONS} className="w-full gap-1.5 px-3 text-sm" /></div>
            </div>
            <div className="flex flex-col gap-1"><Label htmlFor="description">รายละเอียด</Label><Textarea id="description" name="description" placeholder="เช่น อยากได้มุมนั่งจิบกาแฟ" /></div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="milestones">ขั้นตอน บรรทัดละหนึ่งขั้น</Label>
              <Textarea id="milestones" name="milestones" className="min-h-28" placeholder={"จองตั๋ว\nจองที่พัก\nวางแผนเที่ยว"} />
            </div>
          </div>
        </div>
      </RoomPage>
    </form>
  );
}
