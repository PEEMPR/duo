"use client";

import { Trash2 } from "lucide-react";
import { useId, useRef } from "react";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";

/** ปุ่มถังขยะกลมที่หัวหน้า · ถามก่อนลบเพราะลบแล้วกู้ไม่ได้ */
export function ConfirmDelete({ action, id, label, title, detail }: { action: (f: FormData) => Promise<void>; id: string; label: string; title: string; detail?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return (
    <>
      <button
        type="button"
        aria-label={label}
        onClick={() => ref.current?.showModal()}
        className="flex size-11 shrink-0 items-center justify-center rounded-full bg-card text-card-foreground outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        <Trash2 className="size-5" aria-hidden />
      </button>
      <dialog
        ref={ref}
        aria-labelledby={titleId}
        onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
        className="m-auto w-[min(22rem,calc(100vw-2rem))] rounded-xl bg-card p-0 text-card-foreground shadow-paper backdrop:bg-black/50"
      >
        <div className="flex flex-col gap-4 p-5">
          <div>
            <h2 id={titleId} className="text-lg font-bold break-words">{title}</h2>
            <p className="mt-1 text-sm">{detail ?? "ลบแล้วกู้คืนไม่ได้"}</p>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <Button type="button" variant="secondary" autoFocus onClick={() => ref.current?.close()}>เก็บไว้</Button>
            <form action={action}>
              <input type="hidden" name="id" value={id} />
              <SubmitButton className="w-full">ลบ</SubmitButton>
            </form>
          </div>
        </div>
      </dialog>
    </>
  );
}
