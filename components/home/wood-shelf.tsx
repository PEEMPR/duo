/** ชั้นไม้ติดผนัง วางใต้ของที่ตั้งอยู่ (โหลเหรียญ) */
export function WoodShelf() {
  return (
    <span aria-hidden className="-mt-px block">
      <span className="block h-3 rounded-[3px] bg-[var(--wood)]" />
      <span className="flex justify-between px-[8%]">
        <span className="h-3.5 w-1.5 bg-[var(--wood)]" />
        <span className="h-3.5 w-1.5 bg-[var(--wood)]" />
      </span>
    </span>
  );
}
