"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Select แบบ custom (WAI-ARIA "select-only combobox" + listbox)
 * - จอ ≥ 640px: popover ใต้ปุ่ม (พลิกขึ้นถ้าที่ไม่พอ) · จอเล็ก: bottom sheet
 * - ใช้ใน server-action <form> ได้: มี <input type="hidden" name value> ให้ FormData เหมือน <select> เดิม
 * - uncontrolled (defaultValue) หรือ controlled (value + onValueChange)
 * - โฟกัสอยู่ที่ปุ่มเสมอ ใช้ aria-activedescendant ชี้ตัวเลือกที่ active
 */

export type SelectOption = {
  value: string;
  label: string;
  /** ข้อความบนปุ่มเมื่อเลือกตัวนี้ (ค่าเริ่มต้น = label) */
  triggerLabel?: string;
  /** บรรทัดคำอธิบายใต้ label (text-xs) */
  description?: string;
  /** ไอคอนนำหน้า (ส่งเป็น element เช่น <Users /> ได้จาก server component) */
  icon?: React.ReactNode;
  /** จุดสีนำหน้า (ค่า CSS color) ใช้แทน icon */
  dot?: string;
  disabled?: boolean;
  /** เหตุผลที่เลือกไม่ได้ แสดงแทน description เมื่อ disabled */
  disabledReason?: string;
};

export type SelectGroup = {
  /** หัวข้อกลุ่ม (ไม่ใส่ = กลุ่มไม่มีหัวข้อ คั่นด้วยเส้นเฉย ๆ) */
  label?: string;
  options: SelectOption[];
};

export type SelectItem = SelectOption | SelectGroup;

export type SelectProps = {
  options: readonly SelectItem[];
  /** ชื่อฟิลด์ในฟอร์ม (render hidden input) */
  name?: string;
  form?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  /** ไอคอนบนปุ่ม (ไม่ใส่ = ใช้ icon/dot ของตัวเลือกที่เลือกอยู่) */
  icon?: React.ReactNode;
  size?: "default" | "compact";
  /** id ของปุ่ม เพื่อให้ <Label htmlFor> ใช้ได้ */
  id?: string;
  /** ชื่อฟิลด์ ใช้เป็นหัวข้อของ bottom sheet (ไม่ใส่ = อ่านจาก label/aria-label) */
  label?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  disabled?: boolean;
  required?: boolean;
  /** class ของปุ่ม (เช่น ความกว้าง) */
  className?: string;
  /** class ของ popover/sheet */
  contentClassName?: string;
};

type Flat = { opt: SelectOption; index: number; id: string };
type Group = { label?: string; key: string; items: Flat[] };

const POPOVER_MAX_H = 320;
const POPOVER_MIN_W = 224;
const GAP = 6;
const EDGE = 8;
const TYPEAHEAD_MS = 600;

function isGroup(it: SelectItem): it is SelectGroup {
  return Array.isArray((it as SelectGroup).options);
}

function normalize(items: readonly SelectItem[], baseId: string) {
  const groups: Group[] = [];
  const flat: Flat[] = [];
  let loose: Group | null = null;
  const push = (g: Group, opt: SelectOption) => {
    const f = { opt, index: flat.length, id: `${baseId}-opt-${flat.length}` };
    flat.push(f);
    g.items.push(f);
  };
  for (const it of items) {
    if (isGroup(it)) {
      loose = null;
      const g: Group = { label: it.label, key: `g${groups.length}`, items: [] };
      groups.push(g);
      for (const o of it.options) push(g, o);
    } else {
      if (!loose) {
        loose = { key: `g${groups.length}`, items: [] };
        groups.push(loose);
      }
      push(loose, it);
    }
  }
  return { groups: groups.filter((g) => g.items.length > 0), flat };
}

function firstEnabledValue(items: readonly SelectItem[]): string | undefined {
  for (const it of items) {
    if (isGroup(it)) {
      const o = it.options.find((x) => !x.disabled);
      if (o) return o.value;
    } else if (!it.disabled) return it.value;
  }
  return undefined;
}

function hasValue(items: readonly SelectItem[], v: string): boolean {
  return items.some((it) => (isGroup(it) ? it.options.some((o) => o.value === v) : it.value === v));
}

function Lead({ opt }: { opt: SelectOption }) {
  if (opt.icon) return <span className="flex shrink-0 text-primary [&_svg]:size-4.5" aria-hidden>{opt.icon}</span>;
  if (opt.dot) return <span className="size-2.5 shrink-0 rounded-full" style={{ background: opt.dot }} aria-hidden />;
  return null;
}

type Pos = { top?: number; bottom?: number; left: number; width: number; maxHeight: number };

export function Select({
  options,
  name,
  form,
  value: valueProp,
  defaultValue,
  onValueChange,
  placeholder,
  icon,
  size = "default",
  id: idProp,
  label,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  disabled,
  required,
  className,
  contentClassName,
}: SelectProps) {
  const uid = React.useId();
  const triggerId = idProp ?? `${uid}-trigger`;
  const listboxId = `${uid}-listbox`;
  const titleId = `${uid}-title`;
  const controlled = valueProp !== undefined;
  const firstEnabled = React.useMemo(() => firstEnabledValue(options), [options]);
  // เหมือน <select> native: ไม่มี defaultValue (และไม่มี placeholder) → ตัวเลือกแรก
  const [internal, setInternal] = React.useState<string>(() => defaultValue ?? (placeholder ? "" : firstEnabled ?? ""));
  const value = controlled ? valueProp : internal;
  // ค่าปัจจุบันไม่อยู่ในตัวเลือก (เช่นค่าเก่าใน DB) → แสดงเป็นตัวเลือกเพิ่ม ไม่ให้ปุ่มว่างทั้งที่ส่งค่าเก่าอยู่
  const items = React.useMemo<readonly SelectItem[]>(
    () => (value === "" || hasValue(options, value) ? options : [{ value, label: value }, ...options]),
    [options, value],
  );
  const { groups, flat } = React.useMemo(() => normalize(items, uid), [items, uid]);
  const selectedIndex = flat.findIndex((f) => f.opt.value === value);
  const selected = selectedIndex >= 0 ? flat[selectedIndex].opt : undefined;

  const [open, setOpen] = React.useState(false);
  const [mode, setMode] = React.useState<"popover" | "sheet">("popover");
  const [active, setActive] = React.useState(-1);
  const [title, setTitle] = React.useState("");
  const [pos, setPos] = React.useState<Pos | null>(null);
  const [portalEl, setPortalEl] = React.useState<HTMLElement | null>(null);

  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const hiddenRef = React.useRef<HTMLInputElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);
  const sheetRef = React.useRef<HTMLDivElement>(null);
  const typeahead = React.useRef<{ buf: string; t: number }>({ buf: "", t: 0 });
  const emitChange = React.useRef(false);
  const defaultRef = React.useRef(defaultValue);
  defaultRef.current = defaultValue;

  const enabled = (i: number) => i >= 0 && i < flat.length && !flat[i].opt.disabled;
  const step = (from: number, dir: 1 | -1) => {
    for (let i = from + dir; i >= 0 && i < flat.length; i += dir) if (enabled(i)) return i;
    return from;
  };
  const firstIdx = () => step(-1, 1);
  const lastIdx = () => step(flat.length, -1);

  // หัวข้อของ sheet/ชื่อ listbox: label → aria-labelledby → <label for> → aria-label
  const computeTitle = () => {
    if (label) return label;
    if (ariaLabelledBy) {
      const t = ariaLabelledBy.split(/\s+/).map((x) => document.getElementById(x)?.textContent?.trim() ?? "").filter(Boolean).join(" ");
      if (t) return t;
    }
    const lab = Array.from(document.querySelectorAll("label")).find((l) => l.htmlFor === triggerId);
    if (lab?.textContent?.trim()) return lab.textContent.trim();
    return ariaLabel ?? "เลือก";
  };

  const openList = (to?: "selected" | "first" | "last" | number) => {
    if (disabled || flat.length === 0) return;
    const t = triggerRef.current;
    const isWide = typeof window !== "undefined" && window.matchMedia("(min-width: 640px)").matches;
    setMode(isWide ? "popover" : "sheet");
    setTitle(computeTitle());
    setPortalEl((t?.closest("[data-theme-preset]") as HTMLElement | null) ?? document.body);
    let idx: number;
    if (typeof to === "number") idx = to;
    else if (to === "first") idx = firstIdx();
    else if (to === "last") idx = lastIdx();
    else idx = enabled(selectedIndex) ? selectedIndex : firstIdx();
    setActive(enabled(idx) ? idx : -1);
    setPos(null);
    setOpen(true);
  };

  const close = (focusTrigger: boolean) => {
    setOpen(false);
    typeahead.current.buf = "";
    if (focusTrigger) triggerRef.current?.focus({ preventScroll: true });
  };

  const commit = (i: number) => {
    if (!enabled(i)) return;
    const v = flat[i].opt.value;
    if (v !== value) {
      if (!controlled) setInternal(v);
      emitChange.current = true;
      onValueChange?.(v);
    }
    close(true);
  };

  // หลังค่าเปลี่ยนจากผู้ใช้: ยิง change event (bubbles) ที่ hidden input เหมือน <select> native
  React.useEffect(() => {
    if (!emitChange.current) return;
    emitChange.current = false;
    hiddenRef.current?.dispatchEvent(new Event("change", { bubbles: true }));
  }, [value]);

  // form reset (รวมถึง React รีเซ็ตฟอร์มหลัง server action) → กลับไปค่า defaultValue ล่าสุด (เฉพาะ uncontrolled)
  React.useEffect(() => {
    if (controlled) return;
    const f = triggerRef.current?.form;
    if (!f) return;
    const onReset = () => setInternal(defaultRef.current ?? (placeholder ? "" : firstEnabled ?? ""));
    f.addEventListener("reset", onReset);
    return () => f.removeEventListener("reset", onReset);
  }, [controlled, placeholder, firstEnabled]);

  // ตำแหน่ง popover (พลิกขึ้นถ้าข้างล่างไม่พอ)
  const place = React.useCallback(() => {
    const t = triggerRef.current;
    const list = listRef.current;
    if (!t || !list) return;
    const r = t.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(Math.max(r.width, POPOVER_MIN_W), vw - EDGE * 2);
    const left = Math.min(Math.max(r.left, EDGE), vw - width - EDGE);
    const want = Math.min(list.scrollHeight, POPOVER_MAX_H);
    const below = vh - r.bottom - GAP - EDGE;
    const above = r.top - GAP - EDGE;
    if (below >= want || below >= above) setPos({ top: r.bottom + GAP, left, width, maxHeight: Math.max(120, Math.min(POPOVER_MAX_H, below)) });
    else setPos({ bottom: vh - r.top + GAP, left, width, maxHeight: Math.max(120, Math.min(POPOVER_MAX_H, above)) });
  }, []);

  React.useLayoutEffect(() => {
    if (open && mode === "popover" && portalEl) place();
  }, [open, mode, portalEl, place]);

  // ระหว่างเปิด: ติดตาม scroll/resize, คลิกข้างนอกเพื่อปิด, ล็อก scroll ตอนเป็น sheet
  React.useEffect(() => {
    if (!open) return;
    let raf = 0;
    const onMove = (e: Event) => {
      if (e.target instanceof Node && panelRef.current?.contains(e.target)) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const wide = window.matchMedia("(min-width: 640px)").matches;
        setMode(wide ? "popover" : "sheet");
        if (wide) place();
      });
    };
    // คลิกข้างนอก (เฉพาะ popover) — sheet ปิดด้วย click ของ scrim เอง กัน tap ทะลุไปโดนของข้างใต้
    // <label for> ของช่องนี้นับเป็น "ข้างใน" ไม่งั้น pointerdown ปิดแล้ว click ของ label จะเปิดใหม่
    const onDown = (e: PointerEvent) => {
      const n = e.target as Node;
      if (triggerRef.current?.contains(n) || panelRef.current?.contains(n)) return;
      if (n instanceof Element && n.closest("label")?.htmlFor === triggerId) return;
      close(false);
    };
    const sheet = mode === "sheet";
    window.addEventListener("resize", onMove);
    window.addEventListener("scroll", onMove, true);
    if (!sheet) document.addEventListener("pointerdown", onDown, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onMove);
      window.removeEventListener("scroll", onMove, true);
      document.removeEventListener("pointerdown", onDown, true);
    };
  }, [open, mode, place, triggerId]);

  React.useEffect(() => {
    if (!open || mode !== "sheet") return;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev;
    };
  }, [open, mode]);

  // เลื่อนตัวเลือกที่ active ให้อยู่ในกรอบ · sheet: โฟกัสย้ายตาม (roving tabindex)
  React.useEffect(() => {
    if (!open) return;
    if (mode === "popover") {
      // เปลี่ยนจาก sheet เป็น popover ระหว่างเปิด → คืนโฟกัสให้ปุ่ม (popover ใช้ aria-activedescendant)
      if (panelRef.current?.contains(document.activeElement)) triggerRef.current?.focus({ preventScroll: true });
    }
    if (active < 0) return;
    const el = document.getElementById(flat[active]?.id ?? "");
    if (!el) return;
    if (mode === "sheet") el.focus({ preventScroll: true });
    el.scrollIntoView({ block: "nearest" });
  }, [open, mode, active, pos, flat]);

  // type-ahead: ตรงกับต้น label (ไทย/อังกฤษ ไม่สนตัวพิมพ์) พิมพ์ตัวเดิมซ้ำ = วนไปตัวถัดไป
  const matchTypeahead = (ch: string): number => {
    const ta = typeahead.current;
    const now = Date.now();
    ta.buf = now - ta.t > TYPEAHEAD_MS ? ch : ta.buf + ch;
    ta.t = now;
    const buf = ta.buf.toLocaleLowerCase("th");
    const same = buf.length > 1 && [...buf].every((c) => c === buf[0]);
    const needle = same ? buf[0] : buf;
    const start = open ? active : selectedIndex;
    const from = needle.length === 1 ? start + 1 : Math.max(start, 0);
    for (let k = 0; k < flat.length; k++) {
      const i = (from + k + flat.length) % flat.length;
      if (enabled(i) && flat[i].opt.label.toLocaleLowerCase("th").startsWith(needle)) return i;
    }
    return -1;
  };

  const typing = () => !!typeahead.current.buf && Date.now() - typeahead.current.t <= TYPEAHEAD_MS;

  const onKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (disabled) return;
    const k = e.key;
    const printable = k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey;
    if (!open) {
      if (k === "ArrowDown" || k === "ArrowUp" || k === "Enter" || (k === " " && !typing())) {
        e.preventDefault();
        openList("selected");
      } else if (k === "Home") {
        e.preventDefault();
        openList("first");
      } else if (k === "End") {
        e.preventDefault();
        openList("last");
      } else if (printable) {
        const i = matchTypeahead(k);
        if (i >= 0) {
          e.preventDefault();
          openList(i);
        }
      }
      return;
    }
    switch (k) {
      case "ArrowDown":
        e.preventDefault();
        setActive((a) => (a < 0 ? firstIdx() : step(a, 1)));
        return;
      case "ArrowUp":
        e.preventDefault();
        if (e.altKey) {
          if (active >= 0) commit(active);
          else close(true);
          return;
        }
        setActive((a) => (a < 0 ? lastIdx() : step(a, -1)));
        return;
      case "Home":
        e.preventDefault();
        setActive(firstIdx());
        return;
      case "End":
        e.preventDefault();
        setActive(lastIdx());
        return;
      case "PageDown":
        e.preventDefault();
        setActive((a) => {
          let i = a;
          for (let n = 0; n < 10; n++) i = step(i, 1);
          return i;
        });
        return;
      case "PageUp":
        e.preventDefault();
        setActive((a) => {
          let i = a;
          for (let n = 0; n < 10; n++) i = step(i, -1);
          return i;
        });
        return;
      case "Enter":
        e.preventDefault();
        if (active >= 0) commit(active);
        else close(true);
        return;
      case " ":
        if (typing()) break;
        e.preventDefault();
        if (active >= 0) commit(active);
        else close(true);
        return;
      case "Escape":
        // กัน Escape handler อื่น (เช่นลูกโป่งคำพูดของน้อง) ไม่ให้ทำงานซ้ำ — เฉพาะตอนเปิดอยู่
        e.preventDefault();
        e.stopPropagation();
        close(true);
        return;
      case "Tab":
        // sheet เป็น modal: กักโฟกัสไว้ข้างใน · popover: ปิดแล้วให้โฟกัสไปต่อตามปกติ
        if (mode === "sheet") e.preventDefault();
        else close(false);
        return;
    }
    if (printable) {
      const i = matchTypeahead(k);
      if (i >= 0) {
        e.preventDefault();
        setActive(i);
      }
    }
  };

  // ลาก sheet ลงเพื่อปิด
  const drag = React.useRef<{ y: number; dy: number; id: number } | null>(null);
  const onDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    drag.current = { y: e.clientY, dy: 0, id: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onDragMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    d.dy = Math.max(0, e.clientY - d.y);
    if (sheetRef.current) sheetRef.current.style.transform = d.dy ? `translateY(${d.dy}px)` : "";
  };
  const onDragEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (sheetRef.current) sheetRef.current.style.transform = "";
    if (d.dy > 80) close(false);
  };

  const triggerLead = icon ?? (selected ? (selected.icon || selected.dot) && <Lead opt={selected} /> : null);
  const triggerText = selected ? (selected.triggerLabel ?? selected.label) : (placeholder ?? "");
  const isSheet = mode === "sheet";

  const listbox = (
    <div
      ref={listRef}
      id={listboxId}
      role="listbox"
      aria-labelledby={isSheet ? titleId : ariaLabelledBy}
      aria-label={isSheet || ariaLabelledBy ? undefined : title}
      onMouseDown={(e) => e.preventDefault() /* ไม่ให้คลิกย้ายโฟกัส (popover: อยู่ที่ปุ่ม · sheet: อยู่ที่ตัวเลือก active) */}
      onKeyDown={isSheet ? onKeyDown : undefined}
      className={cn("flex flex-col overflow-y-auto overscroll-contain p-1.5", isSheet && "px-3 pb-[max(1rem,env(safe-area-inset-bottom))]")}
      style={!isSheet && pos ? { maxHeight: pos.maxHeight } : undefined}
    >
      {groups.map((g, gi) => {
        const headId = `${uid}-${g.key}`;
        return (
          <div
            key={g.key}
            role="group"
            aria-labelledby={g.label ? headId : undefined}
            className={cn("flex flex-col gap-0.5", gi > 0 && "mt-1.5 border-t pt-1.5")}
          >
            {g.label && (
              <div id={headId} role="presentation" className="px-3 pt-1 pb-1 text-xs font-medium text-muted-foreground">
                {g.label}
              </div>
            )}
            {g.items.map(({ opt, index, id }) => {
              const isSel = index === selectedIndex;
              const isAct = index === active;
              const desc = opt.disabled ? (opt.disabledReason ?? opt.description) : opt.description;
              return (
                <div
                  key={id}
                  id={id}
                  role="option"
                  aria-selected={isSel}
                  aria-disabled={opt.disabled || undefined}
                  data-active={isAct || undefined}
                  tabIndex={isSheet ? (index === active ? 0 : -1) : undefined}
                  onPointerMove={() => {
                    // sheet: ไม่ตาม pointer (นิ้วเลื่อน list จะไปดึงโฟกัส/scroll)
                    if (!isSheet && !opt.disabled && active !== index) setActive(index);
                  }}
                  onClick={() => commit(index)}
                  className={cn(
                    "flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm outline-none select-none",
                    "focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset",
                    isSel ? "bg-accent font-medium text-accent-foreground" : isAct && "bg-muted",
                    isSel && isAct && "ring-2 ring-ring/40 ring-inset",
                    opt.disabled && "cursor-not-allowed opacity-50",
                  )}
                >
                  <Lead opt={opt} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate">{opt.label}</span>
                    {desc && <span className="text-xs font-normal text-muted-foreground">{desc}</span>}
                  </span>
                  <Check className={cn("size-4 shrink-0 text-primary", !isSel && "invisible")} aria-hidden />
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );

  const content =
    open && portalEl
      ? createPortal(
          isSheet ? (
            <>
              <div
                className="fixed inset-0 z-[60] bg-black/40 motion-safe:animate-in motion-safe:fade-in-0"
                aria-hidden
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => close(true)}
              />
              <div
                ref={(el) => {
                  sheetRef.current = el;
                  panelRef.current = el;
                }}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                className={cn(
                  "fixed inset-x-0 bottom-0 z-[60] flex max-h-[80dvh] flex-col rounded-t-3xl border bg-popover text-popover-foreground shadow-lg",
                  "motion-safe:animate-in motion-safe:slide-in-from-bottom motion-safe:duration-200",
                  contentClassName,
                )}
              >
                <div
                  className="shrink-0 cursor-grab touch-none px-5 pt-2.5 pb-2"
                  onPointerDown={onDragStart}
                  onPointerMove={onDragMove}
                  onPointerUp={onDragEnd}
                  onPointerCancel={onDragEnd}
                >
                  <div className="mx-auto h-1 w-10 rounded-full bg-muted-foreground/30" aria-hidden />
                  <div id={titleId} className="mt-3 text-base font-semibold">{title}</div>
                </div>
                {listbox}
              </div>
            </>
          ) : (
            <div
              ref={panelRef}
              className={cn(
                "fixed z-[60] flex flex-col overflow-hidden rounded-2xl border bg-popover text-popover-foreground shadow-lg",
                "motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95 motion-safe:duration-150",
                contentClassName,
              )}
              style={
                pos
                  ? { top: pos.top, bottom: pos.bottom, left: pos.left, width: pos.width }
                  : { top: 0, left: 0, visibility: "hidden" }
              }
            >
              {listbox}
            </div>
          ),
          portalEl,
        )
      : null;

  return (
    <>
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-activedescendant={open && !isSheet && active >= 0 ? flat[active]?.id : undefined}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
        aria-required={required || undefined}
        disabled={disabled}
        form={form}
        data-slot="select-trigger"
        data-state={open ? "open" : "closed"}
        onClick={() => (open ? close(true) : openList("selected"))}
        onKeyDown={onKeyDown}
        className={cn(
          "relative flex w-full min-w-0 items-center gap-2.5 rounded-xl border border-input bg-muted px-3.5 text-left text-base outline-none transition-[color,box-shadow,border-color] md:text-sm",
          size === "compact"
            ? "h-9 gap-1.5 rounded-lg px-2.5 text-sm md:text-sm before:absolute before:inset-x-0 before:-inset-y-1 before:content-['']"
            : "h-11",
          "hover:border-ring/50 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
          "data-[state=open]:border-primary data-[state=open]:shadow-[inset_0_0_0_1px_var(--primary)]",
          "disabled:cursor-not-allowed disabled:opacity-45",
          className,
        )}
      >
        {triggerLead && <span className="flex shrink-0 items-center text-primary [&_svg]:size-4.5" aria-hidden>{triggerLead}</span>}
        <span className={cn("min-w-0 flex-1 truncate", !selected && "text-muted-foreground")}>{triggerText}</span>
        <ChevronDown
          className={cn("size-4 shrink-0 text-muted-foreground motion-safe:transition-transform", open && "rotate-180")}
          aria-hidden
        />
      </button>
      {name !== undefined && <input ref={hiddenRef} type="hidden" name={name} value={value} form={form} />}
      {required && (
        <input
          tabIndex={-1}
          aria-hidden
          required
          value={selected ? value : ""}
          onChange={() => {}}
          onInvalid={() => triggerRef.current?.focus()}
          form={form}
          className="pointer-events-none sr-only"
        />
      )}
      {content}
    </>
  );
}
