"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const MONTHS_LONG = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
const pad = (n: number) => String(n).padStart(2, "0");

type Props = {
  /** ข้อความหัวเดือน เช่น "พฤศจิกายน 2569" */
  title: string;
  /** เดือนที่แสดงอยู่ YYYY-MM (ค.ศ.) */
  month: string;
  selected: string;
  today: string;
  /** ปีที่ข้อมูลจุดมีผล และเดือน (1-12) ที่มีนัด */
  dotYear: number;
  dotMonths: number[];
};

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])';

export function MonthPicker({ title, month, selected, today, dotYear, dotMonths }: Props) {
  const router = useRouter();
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [modal, setModal] = useState(false);
  const [year, setYear] = useState(() => Number(month.slice(0, 4)));
  const [pick, setPick] = useState(() => Number(month.slice(5, 7)));
  const [date, setDate] = useState(selected);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);

  const curYear = Number(month.slice(0, 4));
  const curMonth = Number(month.slice(5, 7));
  const todayYear = Number(today.slice(0, 4));
  const todayMonth = Number(today.slice(5, 7));

  const close = useCallback((restore = true) => {
    setOpen(false);
    if (restore) trigger.current?.focus();
  }, []);

  const openPanel = () => {
    setYear(curYear);
    setPick(curMonth);
    setDate(selected);
    setModal(window.matchMedia("(max-width: 639px)").matches);
    setOpen(true);
  };

  // โฟกัสเข้า panel เมื่อเปิด
  useEffect(() => {
    if (!open) return;
    const el = panel.current?.querySelector<HTMLElement>("[data-initial-focus]") ?? panel.current?.querySelector<HTMLElement>(FOCUSABLE);
    el?.focus();
  }, [open]);

  // คลิกนอก panel (popover) ปิด
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) close(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, close]);

  // เปลี่ยน breakpoint ระหว่างเปิด → ปิด
  useEffect(() => {
    if (!open) return;
    const mq = window.matchMedia("(max-width: 639px)");
    const onChange = () => close(false);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [open, close]);

  // ล็อกการเลื่อนหน้าเมื่อเป็น bottom sheet
  useEffect(() => {
    if (!open || !modal) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open, modal]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close();
      return;
    }
    if (e.key === "Tab" && modal && panel.current) {
      const items = Array.from(panel.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };

  const go = (href: string) => {
    setOpen(false);
    trigger.current?.focus();
    router.push(href, { scroll: false });
  };

  const target = `${year}-${pad(pick)}`;
  const confirm = () => go(`/calendar?m=${target}&d=${selected.startsWith(target) ? selected : `${target}-01`}`);
  const goDate = () => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) go(`/calendar?m=${date.slice(0, 7)}&d=${date}`);
  };
  const panelId = `${uid}-panel`;
  const titleId = `${uid}-title`;

  return (
    <div ref={wrap} className="relative" onKeyDown={open ? onKeyDown : undefined}
      onBlur={(e) => {
        if (open && !modal && !e.currentTarget.contains(e.relatedTarget as Node | null) && e.relatedTarget) close(false);
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => (open ? close(false) : openPanel())}
        className="-mx-2 flex min-h-11 items-center gap-1.5 rounded-md px-2 text-lg leading-none font-semibold outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        {title}
        <ChevronDown className={cn("size-4 text-muted-foreground motion-safe:transition-transform", open && "rotate-180")} aria-hidden />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-[60] bg-black/40 sm:hidden" aria-hidden onClick={() => close()} />
          <div
            ref={panel}
            id={panelId}
            role="dialog"
            aria-modal={modal || undefined}
            aria-labelledby={titleId}
            className={cn(
              "z-[60] flex flex-col gap-4 border bg-card p-4 text-card-foreground shadow-lg",
              "fixed inset-x-0 bottom-0 max-h-[90dvh] overflow-y-auto rounded-t-2xl pb-[max(1rem,env(safe-area-inset-bottom))]",
              "sm:absolute sm:inset-x-auto sm:top-full sm:bottom-auto sm:left-0 sm:mt-2 sm:w-80 sm:rounded-xl sm:pb-4",
            )}
          >
            <div className="mx-auto -mt-1 h-1 w-10 rounded-full bg-muted-foreground/30 sm:hidden" aria-hidden />
            <div className="flex items-center justify-between">
              <h2 id={titleId} className="text-base font-semibold">ไปที่เดือน</h2>
              <Button type="button" variant="ghost" size="icon" className="-mr-2 size-11" aria-label="ปิด" onClick={() => close()}><X /></Button>
            </div>

            <div className="flex items-center justify-between">
              <Button type="button" variant="outline" size="icon" className="size-11" aria-label="ปีก่อน" onClick={() => setYear((y) => y - 1)}><ChevronLeft /></Button>
              <span className="text-base font-medium" aria-live="polite">พ.ศ. {year + 543}</span>
              <Button type="button" variant="outline" size="icon" className="size-11" aria-label="ปีถัดไป" onClick={() => setYear((y) => y + 1)}><ChevronRight /></Button>
            </div>

            <div className="grid grid-cols-3 gap-2" role="group" aria-label="เลือกเดือน">
              {MONTHS.map((label, i) => {
                const m = i + 1;
                const isPick = m === pick;
                const isToday = year === todayYear && m === todayMonth;
                const isShown = year === curYear && m === curMonth;
                const hasDot = year === dotYear && dotMonths.includes(m);
                return (
                  <button
                    key={label}
                    type="button"
                    data-initial-focus={isPick ? "" : undefined}
                    aria-pressed={isPick}
                    aria-label={`${MONTHS_LONG[i]} ${year + 543}${hasDot ? " มีนัด" : ""}${isToday ? " เดือนนี้" : ""}`}
                    onClick={() => setPick(m)}
                    className={cn(
                      "relative flex h-11 items-center justify-center rounded-lg border text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                      isPick ? "border-primary bg-primary font-medium text-primary-foreground" : "border-transparent bg-muted hover:bg-accent",
                      !isPick && isToday && "border-primary text-primary",
                      !isPick && isShown && "bg-accent",
                    )}
                  >
                    {label}
                    {hasDot && <span aria-hidden className={cn("absolute bottom-1 size-1 rounded-full", isPick ? "bg-primary-foreground" : "bg-primary")} />}
                  </button>
                );
              })}
            </div>

            <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); goDate(); }}>
              <label htmlFor={`${uid}-date`} className="text-sm text-muted-foreground">หรือไปวันที่</label>
              <div className="flex gap-2">
                <input
                  id={`${uid}-date`}
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="h-11 min-w-0 flex-1 rounded-md border border-input bg-transparent px-3 text-base sm:text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                />
                <Button type="submit" variant="outline" className="h-11" disabled={!date}>ไป</Button>
              </div>
            </form>

            <div className="flex gap-2">
              <Button type="button" variant="secondary" className="h-11 flex-1" onClick={() => go(`/calendar?d=${today}`)}>วันนี้</Button>
              <Button type="button" className="h-11 flex-[2]" onClick={confirm}>ดู {MONTHS_LONG[pick - 1]} {year + 543}</Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
