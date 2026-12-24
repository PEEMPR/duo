"use client";

import { useEffect, useRef, useState } from "react";
import { formatDateTh } from "@/lib/time";

function dayText(ymd: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return "ยังไม่ได้เลือกวัน";
  return `${formatDateTh(ymd, { weekday: "long" }).replace(/^วัน/, "")} ${formatDateTh(ymd, { day: "numeric", month: "long" })}`;
}

/** หัวกระดาษบอกวันของนัด เปลี่ยนตามช่อง name="date" ของฟอร์มที่ครอบอยู่ */
export function EventDateStrip({ defaultDate }: { defaultDate: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [date, setDate] = useState(defaultDate);

  useEffect(() => {
    setDate(defaultDate);
    const form = ref.current?.closest("form");
    if (!form) return;
    const read = () => setDate((form.elements.namedItem("date") as HTMLInputElement | null)?.value ?? "");
    // reset: ค่าในช่องยังไม่กลับทันที รอรอบถัดไปแล้วค่อยอ่าน
    const onReset = () => setTimeout(read, 0);
    form.addEventListener("input", read);
    form.addEventListener("change", read);
    form.addEventListener("reset", onReset);
    return () => {
      form.removeEventListener("input", read);
      form.removeEventListener("change", read);
      form.removeEventListener("reset", onReset);
    };
  }, [defaultDate]);

  return (
    <p ref={ref} aria-live="polite" className="rounded-t-lg bg-pop-deep px-4 py-2 text-center text-xl font-bold text-pop-foreground">
      {dayText(date)}
    </p>
  );
}
