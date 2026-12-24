import { Planks } from "@/components/home/planks";
import { cn } from "@/lib/utils";

/**
 * หน้าย่อยที่เป็นผนัง + พื้นไม้ท้ายหน้า (ปฏิทิน เพิ่มนัด กิจกรรม เช็กอิน ประวัติ)
 * floor = ของบนพื้น: น้อง (<PetSprite>) และ/หรือปุ่มหลักของหน้า · wide = เนื้อหากว้างได้บนจอใหญ่
 * data-room-home: layout ถอดระยะขอบของ <main> และซ่อนน้องมุมจอ
 */
export function RoomPage({ children, floor, wide = false }: { children: React.ReactNode; floor?: React.ReactNode; wide?: boolean }) {
  return (
    <div data-room-home className="flex min-h-dvh flex-col">
      <div className={cn("mx-auto w-full max-w-md flex-1 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-8 md:px-8 md:pt-8", wide ? "md:max-w-6xl" : "md:max-w-2xl")}>{children}</div>
      <section className="on-floor relative border-t-[12px] border-trim bg-floor pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <Planks />
        <div className={cn("relative mx-auto flex min-h-24 w-full max-w-md items-end gap-3 px-4 pt-4 md:px-8", wide ? "md:max-w-6xl" : "md:max-w-2xl")}>{floor}</div>
      </section>
    </div>
  );
}
