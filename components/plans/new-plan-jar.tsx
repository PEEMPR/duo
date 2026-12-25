"use client";

import { useEffect, useRef, useState } from "react";
import { PlanJar } from "@/components/home/plan-jar";
import { WoodShelf } from "@/components/home/wood-shelf";

/** โหลเปล่าบนชั้น: เหรียญเส้นเพิ่มตามจำนวนบรรทัดในช่อง name="milestones" ของฟอร์มที่ครอบอยู่ */
export function NewPlanJar() {
  const ref = useRef<HTMLDivElement>(null);
  const [steps, setSteps] = useState(0);

  useEffect(() => {
    const form = ref.current?.closest("form");
    if (!form) return;
    // นับแบบเดียวกับตอนบันทึก: ข้ามบรรทัดว่าง
    const read = () => {
      const value = (form.elements.namedItem("milestones") as HTMLTextAreaElement | null)?.value ?? "";
      setSteps(value.split("\n").filter((line) => line.trim()).length);
    };
    // reset: ค่าในช่องยังไม่กลับทันที รอรอบถัดไปแล้วค่อยอ่าน
    const onReset = () => setTimeout(read, 0);
    read();
    form.addEventListener("input", read);
    form.addEventListener("reset", onReset);
    return () => {
      form.removeEventListener("input", read);
      form.removeEventListener("reset", onReset);
    };
  }, []);

  return (
    <div ref={ref}>
      <div className="flex items-end gap-4 px-4">
        <PlanJar done={0} total={steps} ghost className="w-24 [&_circle]:[stroke-dasharray:2_2]" />
        <p aria-live="polite" className="white-paper mb-5 min-w-0 rounded-xl bg-card px-3 py-2 text-sm break-words text-card-foreground">
          {steps ? `${steps} ขั้น ได้ ${steps} เหรียญเลย` : "เพิ่มขั้นตอน แล้วเก็บเหรียญกัน"}
        </p>
      </div>
      <WoodShelf />
    </div>
  );
}
