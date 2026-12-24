"use client";

import { Check } from "lucide-react";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/utils";

/** ช่องติ๊กบนกระดาษ: กดแล้วเปลี่ยนให้เห็นทันทีระหว่างรอบันทึก · sub = บรรทัดเล็กใต้ชื่อ */
export function TaskButton({ text, sub, done = false }: { text: string; sub?: string; done?: boolean }) {
  const { pending } = useFormStatus();
  const ticked = pending ? !done : done;
  return (
    <button
      type="submit"
      disabled={pending}
      aria-label={`${done ? "ยกเลิกเสร็จ" : "ทำเสร็จแล้ว"}: ${text}`}
      className="flex min-h-11 w-full touch-manipulation items-center gap-2 rounded-md text-left text-sm leading-tight outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <span aria-hidden className={cn("flex size-5 shrink-0 items-center justify-center rounded-[5px] border-2 border-current", ticked && "border-primary bg-primary text-primary-foreground")}>
        {ticked && <Check className="size-3.5" strokeWidth={3} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("line-clamp-2 break-words", ticked && "line-through")}>{text}</span>
        {sub && <span className="line-clamp-1 break-words text-muted-foreground">{sub}</span>}
      </span>
    </button>
  );
}
