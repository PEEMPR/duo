"use client";

import { createContext, useActionState, useContext } from "react";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

// ปุ่มบันทึกอยู่บนพื้นไม้นอก <form> จึงใช้ useFormStatus ไม่ได้ ต้องแชร์สถานะกำลังบันทึกผ่าน context
const Saving = createContext<{ formAction: (f: FormData) => void; pending: boolean } | null>(null);
const FORM_ID = "note-form";

export function NoteSaving({ action, children }: { action: (f: FormData) => Promise<void>; children: React.ReactNode }) {
  const [, formAction, pending] = useActionState(async (_: undefined, f: FormData) => {
    await action(f);
    return undefined;
  }, undefined);
  return <Saving.Provider value={{ formAction, pending }}>{children}</Saving.Provider>;
}

export function NoteForm({ children, className }: { children: React.ReactNode; className?: string }) {
  const { formAction } = useContext(Saving)!;
  return <form id={FORM_ID} action={formAction} className={className}>{children}</form>;
}

/** ปิดปุ่มระหว่างบันทึก กันกดซ้ำ (กด Enter ในช่องหัวข้อก็ถูกกันด้วย) */
export function SaveButton({ className }: { className?: string }) {
  const { pending } = useContext(Saving)!;
  return (
    <Button type="submit" form={FORM_ID} size="lg" disabled={pending} className={className}>
      {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Check aria-hidden />} บันทึก
    </Button>
  );
}
