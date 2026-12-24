"use client";

import { useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PRESETS } from "./filters";

/** เลือกช่วงวันที่เอง: มือถือ = bottom sheet, เดสก์ท็อป = popover ใต้แถบตัวกรอง (ต้องวางใน wrapper ที่ relative) */
export function RangeSheet({
  open,
  today,
  initial,
  onClose,
  onApply,
}: {
  open: boolean;
  today: string;
  initial: { from?: string; to?: string };
  onClose: () => void;
  onApply: (r: { from: string; to: string }) => void;
}) {
  const uid = useId();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [preset, setPreset] = useState<string | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    setFrom(initial.from ?? "");
    setTo(initial.to ?? "");
    setPreset(null);
    const t = setTimeout(() => first.current?.focus(), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // มือถือ: ล็อกการเลื่อนหน้าพื้นหลังขณะเปิดแผ่น
  useEffect(() => {
    if (!open || typeof window === "undefined" || window.innerWidth >= 640) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  if (!open) return null;
  const invalid = !!from && !!to && from > to;
  const incomplete = !from || !to;

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== "Tab" || !panel.current) return;
    const els = Array.from(panel.current.querySelectorAll<HTMLElement>("button:not([disabled]), input"));
    if (!els.length) return;
    const a = els[0], z = els[els.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  }

  return (
    <div className="fixed inset-0 z-[60] sm:contents" onKeyDown={onKeyDown}>
      <div className="fixed inset-0 z-[60] bg-black/40 sm:bg-transparent" onClick={onClose} aria-hidden />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${uid}-t`}
        className="fixed inset-x-0 bottom-0 z-[60] flex max-h-[85vh] flex-col gap-4 overflow-y-auto rounded-t-2xl border bg-card p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-card-foreground shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:bottom-auto sm:top-full sm:mt-2 sm:w-[360px] sm:rounded-xl"
      >
        <div className="flex items-center justify-between">
          <h3 id={`${uid}-t`} className="font-semibold">เลือกช่วงวันที่</h3>
          <button type="button" onClick={onClose} aria-label="ปิด" className="-m-2 flex size-11 items-center justify-center rounded-full text-muted-foreground hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:outline-none">
            <X className="size-4" />
          </button>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="ช่วงที่ใช้บ่อย">
          {PRESETS.map((p, i) => (
            <button
              key={p.id}
              ref={i === 0 ? first : undefined}
              type="button"
              aria-pressed={preset === p.id}
              onClick={() => {
                const r = p.range(today);
                setFrom(r.from);
                setTo(r.to);
                setPreset(p.id);
              }}
              className={`h-11 rounded-full border px-4 text-sm transition-colors focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:outline-none ${preset === p.id ? "border-primary bg-primary text-primary-foreground" : "bg-muted hover:bg-accent"}`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted-foreground">ตั้งแต่</span>
            <input type="date" value={from} max={to || undefined} onChange={(e) => { setFrom(e.target.value); setPreset(null); }} aria-invalid={invalid} className="h-11 min-w-0 rounded-xl border border-input bg-muted px-2.5 text-base outline-none focus-visible:ring-[3px] focus-visible:ring-ring sm:text-sm" />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted-foreground">ถึง</span>
            <input type="date" value={to} min={from || undefined} onChange={(e) => { setTo(e.target.value); setPreset(null); }} aria-invalid={invalid} className="h-11 min-w-0 rounded-xl border border-input bg-muted px-2.5 text-base outline-none focus-visible:ring-[3px] focus-visible:ring-ring sm:text-sm" />
          </label>
        </div>
        {invalid && <p role="alert" className="text-sm text-destructive">วันเริ่มต้องไม่หลังวันสิ้นสุด</p>}
        {!invalid && incomplete && <p className="text-sm text-muted-foreground">เลือกทั้งวันเริ่มและวันสิ้นสุด</p>}
        <div className="flex gap-2">
          <Button type="button" variant="outline" className="h-11" onClick={() => { setFrom(""); setTo(""); setPreset(null); }}>ล้าง</Button>
          <Button type="button" className="h-11 flex-1" disabled={invalid || incomplete} onClick={() => onApply({ from, to })}>ดูนัดในช่วงนี้</Button>
        </div>
      </div>
    </div>
  );
}
