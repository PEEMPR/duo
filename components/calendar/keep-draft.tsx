"use client";

import { useEffect, useRef } from "react";

const KEY = "duo:event-draft";

/** จำสิ่งที่พิมพ์ไว้ตอนกดบันทึก ถ้าบันทึกไม่ผ่านก็เติมคืนให้ · restore = เปิดหน้านี้มาพร้อม error */
export function KeepDraft({ restore }: { restore: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  // ดูแค่ตอนเปิดหน้า: หน้าที่รีเฟรชเองระหว่างพิมพ์ต้องไม่เขียนทับของใหม่
  const restoreOnMount = useRef(restore);

  useEffect(() => {
    const form = ref.current?.closest("form");
    if (!form) return;
    // บางเบราว์เซอร์ปิด sessionStorage: ข้ามไป ฟอร์มยังใช้ได้ปกติ
    const save = () => {
      try {
        const data = [...new FormData(form)].filter(([k, v]) => typeof v === "string" && k !== "remindBefore" && !k.startsWith("$"));
        sessionStorage.setItem(KEY, JSON.stringify(data));
      } catch {}
    };
    const fill = () => {
      try {
        for (const [name, value] of JSON.parse(sessionStorage.getItem(KEY) ?? "[]") as [string, string][]) {
          const el = form.elements.namedItem(name);
          if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
            el.value = value;
            el.dispatchEvent(new Event("change", { bubbles: true }));
          }
        }
      } catch {}
    };
    // React รีเซ็ตฟอร์มเองหลัง action จบ: รอให้ค่าเริ่มต้นกลับเข้าช่องก่อนแล้วค่อยเติม
    const onReset = () => setTimeout(fill, 0);
    form.addEventListener("submit", save, true);
    form.addEventListener("reset", onReset);
    if (restoreOnMount.current) fill();
    else {
      try {
        sessionStorage.removeItem(KEY);
      } catch {}
    }
    return () => {
      form.removeEventListener("submit", save, true);
      form.removeEventListener("reset", onReset);
    };
  }, []);

  return <span ref={ref} hidden />;
}
