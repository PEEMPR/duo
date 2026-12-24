"use client";

import { CalendarDays } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { addItemAction } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";

/** กระดาษจดของใหม่ลงรายการ · บันทึกเสร็จแล้วพิมพ์อันต่อไปได้เลย */
export function AddItemForm({ listId, placeholder, people }: { listId: string; placeholder: string; people: { value: string; label: string }[] }) {
  const formRef = useRef<HTMLFormElement>(null);
  const textRef = useRef<HTMLInputElement>(null);
  const [hasDate, setHasDate] = useState(false);

  // React รีเซ็ตฟอร์มหลัง server action สำเร็จ: คืนป้าย "ใส่วัน" และโฟกัสช่องข้อความ
  useEffect(() => {
    const f = formRef.current;
    if (!f) return;
    const onReset = () => {
      setHasDate(false);
      textRef.current?.focus({ preventScroll: true });
    };
    f.addEventListener("reset", onReset);
    return () => f.removeEventListener("reset", onReset);
  }, []);

  return (
    <form ref={formRef} action={addItemAction} className="flex flex-col gap-2.5">
      <input type="hidden" name="listId" value={listId} />
      <Input ref={textRef} name="text" placeholder={placeholder} aria-label={placeholder} required maxLength={500} />
      <div className="flex flex-wrap gap-2">
        <Select name="assigneeId" defaultValue="" aria-label="ใครทำ" className="w-auto min-w-28 flex-1 basis-0 gap-1.5 px-3 text-sm" options={people} />
        <span className="relative flex min-w-34 flex-1 basis-0">
          <Input
            name="dueDate"
            type="date"
            aria-label="กำหนดวัน"
            onChange={(e) => setHasDate(!!e.target.value)}
            className={cn("peer", !hasDate && "not-focus:text-transparent")}
          />
          {!hasDate && (
            <span aria-hidden className="pointer-events-none absolute inset-y-0 left-3 flex items-center gap-2 text-sm text-muted-foreground peer-focus:hidden">
              <CalendarDays className="size-4" />
              ใส่วัน
            </span>
          )}
        </span>
        <SubmitButton className="ml-auto">เพิ่ม</SubmitButton>
      </div>
    </form>
  );
}
