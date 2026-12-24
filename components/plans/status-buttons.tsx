"use client";

import { useFormStatus } from "react-dom";
import { STATUS_OPTIONS, type PlanStatus } from "@/components/plans/status";
import { cn } from "@/lib/utils";

/** แถบเลือกสถานะ: กดแล้วบันทึกเลย ระหว่างรอให้ตัวที่กดติดหมึกก่อน */
export function StatusButtons({ current }: { current: PlanStatus }) {
  const { pending, data } = useFormStatus();
  const active = pending ? (data?.get("status") ?? current) : current;
  return (
    <div role="group" aria-label="สถานะแผน" className="grid grid-cols-2 gap-2">
      {STATUS_OPTIONS.map((o) => (
        <button
          key={o.value}
          type="submit"
          name="status"
          value={o.value}
          disabled={pending}
          aria-pressed={active === o.value}
          className={cn(
            "min-h-11 min-w-0 touch-manipulation rounded-xl px-3 text-sm font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
            active === o.value ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-accent",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
