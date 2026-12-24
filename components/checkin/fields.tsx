import { Plus } from "lucide-react";
import { MOOD_LABELS } from "@/components/mood";
import { MoodFace } from "@/components/pet/pet-sprite";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Mine = { mood: number; energy: number; gratitude: string | null; need: string | null; note: string | null };

const LEVELS = [1, 2, 3, 4, 5];
const area = "bg-card text-card-foreground";
const summary = "flex min-h-11 cursor-pointer items-center rounded-md text-sm font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring";

/** ช่องกรอกเช็กอินทั้งหมด (ชื่อฟิลด์ตาม checkinAction) */
export function CheckinFields({ mine, character, myName, partnerName }: { mine: Mine | null; character: string | null; myName: string; partnerName: string }) {
  return (
    <div className="flex flex-col gap-4">
      <fieldset className="min-w-0">
        <legend className="mb-2 max-w-full text-lg font-bold break-words">วันนี้ {myName} เป็นยังไงบ้าง</legend>
        <div className="-mx-1 grid grid-cols-5 gap-1">
          {MOOD_LABELS.map((label, i) => (
            <label key={label} className="relative flex min-w-0 cursor-pointer">
              <input type="radio" name="mood" value={i + 1} defaultChecked={mine?.mood === i + 1} required className="peer sr-only" />
              <span className="flex w-full min-w-0 flex-col items-center gap-1 rounded-xl border-2 border-transparent bg-card/40 py-1.5 text-center text-sm leading-tight break-words peer-checked:border-foreground peer-checked:bg-card peer-checked:font-semibold peer-checked:text-card-foreground peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring">
                <MoodFace character={character} mood={i + 1} className="h-auto w-full max-w-11" />
                {label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="min-w-0">
        <legend className="text-sm font-semibold">พลังงาน</legend>
        <div className="flex gap-1.5">
          {LEVELS.map((n) => (
            <label key={n} className="relative flex h-11 min-w-0 flex-1 cursor-pointer items-center">
              <input type="radio" name="energy" value={n} defaultChecked={mine?.energy === n} required aria-label={`พลังงาน ${n} จาก 5`} className="peer sr-only" />
              {/* ขีดเป็นสีเมื่อตัวเองหรือขีดถัดไปถูกเลือก */}
              <span className="h-5 w-full rounded-full border-2 border-foreground bg-card peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring [label:has(:checked)>&]:bg-[#f6c42f] [label:has(~label_:checked)>&]:bg-[#f6c42f]" />
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex min-w-0 flex-col gap-1.5">
        <Label htmlFor="need" className="break-words">อยากได้อะไรจาก {partnerName}</Label>
        <Textarea id="need" name="need" rows={2} className={area} placeholder="เช่น อยากให้กอดเยอะ ๆ" defaultValue={mine?.need ?? ""} />
      </div>
      <div className="flex min-w-0 flex-col gap-1.5">
        <Label htmlFor="gratitude" className="break-words">ขอบคุณ {partnerName} เรื่องอะไร</Label>
        <Textarea id="gratitude" name="gratitude" rows={2} className={area} placeholder="เช่น ขอบคุณที่ทำกับข้าว" defaultValue={mine?.gratitude ?? ""} />
      </div>

      <details open={!!mine?.note}>
        <summary className={summary}>
          <Plus className="mr-1 size-4" aria-hidden />
          เพิ่มโน้ต
        </summary>
        <Textarea name="note" rows={2} aria-label="โน้ตเพิ่มเติม" className={area} defaultValue={mine?.note ?? ""} />
      </details>
    </div>
  );
}
