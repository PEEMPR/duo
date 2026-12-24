"use client";

import { useState } from "react";
import { Check, Copy, X } from "lucide-react";
import { Button } from "@/components/ui/button";

/** ปุ่มคัดลอกข้อความ (โค้ดเชิญ ที่อยู่ MCP) · what = อ่านให้ screen reader */
export function CopyButton({ text, what, className }: { text: string; what: string; className?: string }) {
  const [result, setResult] = useState<"ok" | "fail" | null>(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setResult("ok");
    } catch {
      setResult("fail");
    }
    setTimeout(() => setResult(null), 2500);
  };
  return (
    <>
      <Button type="button" onClick={copy} className={className}>
        {result === "ok" ? <Check aria-hidden /> : result === "fail" ? <X aria-hidden /> : <Copy aria-hidden />}
        {result === "ok" ? "คัดลอกแล้ว" : result === "fail" ? "คัดลอกไม่ได้" : "คัดลอก"}
        <span className="sr-only">{what}</span>
      </Button>
      <span role="status" className="sr-only">{result === "ok" ? `คัดลอก${what}แล้ว` : result === "fail" ? `คัดลอก${what}ไม่ได้ กดค้างที่ข้อความเพื่อคัดลอกเอง` : ""}</span>
    </>
  );
}
