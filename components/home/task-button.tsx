"use client";

import { Check } from "lucide-react";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/utils";

/** ช่องติ๊กบนกระดาษโน้ต: กดแล้วติ๊กให้เห็นทันทีระหว่างรอบันทึก */
export function TaskButton({ text }: { text: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-label={`ทำเสร็จแล้ว: ${text}`}
      className="flex min-h-11 w-full touch-manipulation items-center gap-2 rounded-md text-left text-sm leading-tight outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <span aria-hidden className={cn("flex size-5 shrink-0 items-center justify-center rounded-[5px] border-2 border-current", pending && "bg-primary text-primary-foreground")}>
        {pending && <Check className="size-3.5" strokeWidth={3} />}
      </span>
      <span className={cn("line-clamp-2 min-w-0 break-words", pending && "line-through")}>{text}</span>
    </button>
  );
}
