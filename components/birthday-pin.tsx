import { Cake } from "lucide-react";
import type { BirthdayPin } from "@/lib/core";

export function birthdayLabel(b: Pick<BirthdayPin, "name" | "isMe">) {
  return `วันเกิด ${b.name}${b.isMe ? " (ฉัน)" : ""}`;
}

/** แถววันเกิดในรายการของวัน — ไม่มีปุ่มลบ ไม่แสดงอายุ */
export function BirthdayRow({ pin }: { pin: BirthdayPin }) {
  return (
    <li className="flex items-start gap-3 bg-pink-100 px-4 py-3 text-sm leading-snug text-pink-950 shadow-paper-sm dark:bg-pink-950 dark:text-pink-50">
      <Cake className="mt-0.5 size-4 shrink-0 text-pink-600 dark:text-pink-300" aria-label="วันเกิด" role="img" />
      <div className="min-w-0 flex-1">
        <p className="text-base font-bold break-words"> {birthdayLabel(pin)}</p>
        {pin.isMe && <p className="mt-1">แก้ได้ที่ ตั้งค่า → โปรไฟล์</p>}
      </div>
    </li>
  );
}
