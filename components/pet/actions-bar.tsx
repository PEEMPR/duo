"use client";

import { Cookie, Heart, HeartHandshake } from "lucide-react";
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import type { RoomState } from "@/lib/core/pet";
import { feedTreatAction, hugAction, missAction, type RoomActionResult } from "@/app/(app)/room/actions";
import { DEFAULT_FOOD, FOODS, foodOf, type FoodId } from "@/lib/foods";
import { cn } from "@/lib/utils";
import { ROOM_PAPER } from "./rooms/paper";

type Kind = "hug" | "miss" | "treat";
type Target = "me" | "partner";

const btn =
  "relative flex min-h-14 flex-1 touch-manipulation flex-col items-center justify-center gap-1 rounded-[1.125rem] bg-card px-2 py-2 text-sm font-semibold text-card-foreground shadow-paper-sm outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-card";

/**
 * floating = แผงเลือกอาหารลอยเหนือปุ่ม (ปุ่มอยู่ชิดขอบล่างของจอ)
 * column = จอคอม (lg) เรียงปุ่มลงมาข้างน้อง
 * room = หน้าห้องของน้อง: ปุ่มกระดาษขาว กอดเป็นสีหมึก ข้อความใต้ปุ่มใช้สี --room-ink บนพื้น
 */
export function ActionsBar({ state, onChange, floating = false, room = false, column = false }: { state: RoomState; onChange: Dispatch<SetStateAction<RoomState>>; floating?: boolean; room?: boolean; column?: boolean }) {
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const [msg, setMsg] = useState<{ text: string; error: boolean } | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [food, setFood] = useState<FoodId>(DEFAULT_FOOD);
  const timer = useRef<number | null>(null);
  useEffect(() => () => {
    if (timer.current != null) window.clearTimeout(timer.current);
  }, []);

  const { partner, me } = state;
  const treats = me.treats;
  const noPartner = !partner;
  const partnerName = partner?.name || "อีกฝ่าย";

  const toast = (text: string, error: boolean) => {
    setMsg({ text, error });
    if (timer.current != null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMsg(null), 4000);
  };

  const run = async (kind: Kind, target: Target, call: () => Promise<RoomActionResult>, extra?: { food: FoodId }) => {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    setChoosing(false);
    try {
      const r = await call();
      if (r.state) onChange(r.state);
      if (r.ok) {
        window.dispatchEvent(new CustomEvent("duo-pet", { detail: { type: kind, from: "me", target, ...extra } }));
      } else if (r.retryAfter != null) {
        toast(`รออีก ${Math.max(1, Math.ceil(r.retryAfter))} วินาทีนะ`, false);
      } else {
        toast("ทำไม่สำเร็จ ลองใหม่อีกครั้ง", true);
      }
    } catch {
      toast("ทำไม่สำเร็จ ลองใหม่อีกครั้ง", true);
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  };

  const feed = (t: Target) => run("treat", t, () => feedTreatAction(t, food), { food });
  const onFeedClick = () => setChoosing((v) => !v);

  return (
    <div className={cn("relative flex flex-col gap-2", room && cn(ROOM_PAPER, "[&_button:disabled]:opacity-75"))}>
      <div className={cn("flex gap-2", column && "lg:flex-col lg:gap-3 lg:[&>button]:flex-none lg:[&>button]:flex-row lg:[&>button]:gap-2")}>
        <button type="button" className={cn(btn, room && "bg-primary text-primary-foreground hover:bg-primary/90 disabled:hover:bg-primary")} disabled={pending || noPartner} onClick={() => run("hug", "partner", hugAction)}>
          <HeartHandshake className="size-5" aria-hidden />
          กอด
        </button>
        <button type="button" className={btn} disabled={pending || noPartner} onClick={() => run("miss", "partner", missAction)}>
          <Heart className="size-5" aria-hidden />
          คิดถึง
        </button>
        <button
          type="button"
          className={btn}
          disabled={pending || treats <= 0}
          aria-expanded={choosing}
          onClick={onFeedClick}
        >
          <Cookie className="size-5" aria-hidden />
          ป้อนขนม
          <span className={cn("absolute -top-2 -right-1 min-w-6 rounded-full bg-primary px-1.5 py-0.5 text-center text-xs font-semibold text-primary-foreground shadow", room && "text-sm ring-2 ring-card")}>
            <span aria-hidden>🍪 {treats}</span>
            <span className="sr-only">ขนม {treats} ชิ้น</span>
          </span>
        </button>
      </div>

      {choosing && (
        <div className={cn("flex flex-col gap-2 rounded-2xl border p-2", floating ? "absolute inset-x-0 bottom-full z-20 mb-4 bg-popover text-popover-foreground shadow-lg" : "bg-card/60", column && "lg:left-auto lg:w-72")}>
          <div role="radiogroup" aria-label="เลือกอาหาร" className="flex justify-between gap-1">
            {FOODS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="radio"
                aria-checked={food === f.id}
                aria-label={f.name}
                title={f.name}
                onClick={() => setFood(f.id)}
                className={cn(
                  "flex size-11 touch-manipulation items-center justify-center rounded-xl border text-2xl leading-none outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                  food === f.id ? "border-primary bg-primary/15 ring-1 ring-primary" : "border-transparent hover:bg-accent",
                )}
              >
                <span aria-hidden>{f.emoji}</span>
              </button>
            ))}
          </div>
          <div role="group" aria-label="เลือกน้องที่จะป้อน" className="flex gap-2">
            {partner && (
              <button type="button" className={cn(btn, "min-h-11 flex-row", room && "min-w-0 border break-words")} disabled={pending || treats <= 0} onClick={() => feed("partner")}>
                ป้อน{foodOf(food).emoji} น้องของ {partnerName}
              </button>
            )}
            <button type="button" className={cn(btn, "min-h-11 flex-row", room && "min-w-0 border")} disabled={pending || treats <= 0} onClick={() => feed("me")}>
              ป้อน{foodOf(food).emoji} น้องของฉัน
            </button>
          </div>
        </div>
      )}

      {(noPartner || treats <= 0) && (
        <p className={cn("text-center text-xs text-muted-foreground", room && "text-sm text-(--room-ink)")}>
          {noPartner ? "ยังไม่มีคู่" : null}
          {noPartner && treats <= 0 ? " · " : null}
          {treats <= 0 ? "ทำรายการให้เสร็จหรือเช็กอินเพื่อรับขนม (วันละ 5 ชิ้น)" : null}
        </p>
      )}

      <p role="status" aria-live="polite" className={cn("min-h-4 text-center text-xs", msg?.error ? "text-destructive" : "text-muted-foreground", room && "min-h-5 text-sm text-(--room-ink)")}>
        {msg?.text ?? ""}
      </p>
    </div>
  );
}
