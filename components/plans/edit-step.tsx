"use client";

import { Pencil } from "lucide-react";
import { useId, useRef, useState } from "react";
import { deleteMilestoneAction, updateMilestoneAction } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** ปุ่มดินสอท้ายขั้นตอน: แก้ชื่อ หรือลบ (ถามยืนยันก่อน) */
export function EditStep({ id, title }: { id: string; title: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [asking, setAsking] = useState(false);
  const titleId = useId();
  const close = () => ref.current?.close();
  const run = (action: (f: FormData) => Promise<void>) => async (f: FormData) => {
    await action(f);
    close();
  };
  return (
    <>
      <button
        type="button"
        aria-label={`แก้ไขขั้นตอน: ${title}`}
        onClick={() => {
          form.current?.reset(); // ทิ้งที่พิมพ์ค้างจากรอบก่อนที่กดยกเลิก
          setAsking(false);
          ref.current?.showModal();
        }}
        className="flex size-11 shrink-0 items-center justify-center rounded-full outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        <Pencil className="size-4" aria-hidden />
      </button>
      <dialog
        ref={ref}
        aria-labelledby={titleId}
        onClick={(e) => e.target === e.currentTarget && close()}
        className="m-auto w-[min(22rem,calc(100vw-2rem))] rounded-xl bg-card p-0 text-card-foreground shadow-paper backdrop:bg-black/50"
      >
        <div className="flex flex-col gap-4 p-5">
          <h2 id={titleId} className="text-lg font-bold">{asking ? "ลบขั้นตอนนี้ไหม" : "แก้ไขขั้นตอน"}</h2>
          <form ref={form} action={run(updateMilestoneAction)} hidden={asking} className="flex flex-col gap-4 [&[hidden]]:hidden">
            <input type="hidden" name="id" value={id} />
            {/* pattern: กันบันทึกชื่อที่มีแต่ช่องว่าง */}
            <Input name="title" aria-label="ชื่อขั้นตอน" defaultValue={title} required pattern=".*\S.*" maxLength={200} autoComplete="off" />
            <div className="grid grid-cols-2 gap-2.5">
              <Button type="button" variant="secondary" onClick={close}>ยกเลิก</Button>
              <SubmitButton>บันทึก</SubmitButton>
            </div>
            <button type="button" onClick={() => setAsking(true)} className="min-h-11 rounded-md text-sm font-semibold text-destructive underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring">
              ลบขั้นตอนนี้
            </button>
          </form>
          {asking && (
            <>
              <p className="text-sm break-words">&quot;{title}&quot; จะหายไปและกู้คืนไม่ได้</p>
              <div className="grid grid-cols-2 gap-2.5">
                <Button type="button" variant="secondary" autoFocus onClick={() => setAsking(false)}>เก็บไว้</Button>
                <form action={run(deleteMilestoneAction)}>
                  <input type="hidden" name="id" value={id} />
                  <SubmitButton className="w-full">ลบ</SubmitButton>
                </form>
              </div>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
