"use client";

import { useRef, useState } from "react";
import { FONT_COOKIE, FONT_SCALES, fontScalePct, type FontScaleId } from "@/lib/font-scale";
import { cn } from "@/lib/utils";

const LABEL_SIZE: Record<FontScaleId, string> = { sm: "text-sm", md: "text-base", lg: "text-lg", xl: "text-xl" };

export function FontSizePicker({ initial }: { initial: FontScaleId }) {
  const [value, setValue] = useState<FontScaleId>(initial);
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  function choose(id: FontScaleId) {
    setValue(id);
    const el = document.documentElement;
    el.style.fontSize = id === "md" ? "" : `${fontScalePct(id)}%`;
    el.dataset.font = id;
    const secure = location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${FONT_COOKIE}=${id}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const i = FONT_SCALES.findIndex((s) => s.id === value);
    let n = i;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") n = (i + 1) % FONT_SCALES.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = (i - 1 + FONT_SCALES.length) % FONT_SCALES.length;
    else return;
    e.preventDefault();
    choose(FONT_SCALES[n].id);
    refs.current[FONT_SCALES[n].id]?.focus();
  }

  return (
    <div role="radiogroup" aria-label="ขนาดตัวอักษร" onKeyDown={onKeyDown} className="grid grid-cols-4 gap-2">
      {FONT_SCALES.map((s) => {
        const active = value === s.id;
        return (
          <button
            key={s.id}
            ref={(el) => {
              refs.current[s.id] = el;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => choose(s.id)}
            className={cn(
              "flex min-h-12 min-w-0 items-center justify-center rounded-xl bg-muted px-1 py-2 text-center leading-tight font-semibold break-words transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring",
              LABEL_SIZE[s.id],
              active && "bg-primary text-primary-foreground hover:bg-primary",
            )}
          >
            {s.label}
          </button>
        );
      })}
    </div>
  );
}
