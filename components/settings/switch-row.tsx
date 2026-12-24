/** แถวสวิตช์ (ข้างในยังเป็น checkbox ของฟอร์มเดิม) */
export function SwitchRow({ name, label, hint, defaultChecked }: { name: string; label: string; hint?: string; defaultChecked: boolean }) {
  return (
    <label className="relative flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm">
      <span className="min-w-0 break-words">
        {label}
        {hint && <span className="block text-muted-foreground">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" name={name} defaultChecked={defaultChecked} className="peer sr-only" />
      <span
        aria-hidden
        className="relative h-7 w-12 shrink-0 rounded-full border-2 border-foreground bg-card transition-colors after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-foreground after:transition-transform peer-checked:bg-primary peer-checked:after:translate-x-5 peer-checked:after:bg-note peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring motion-reduce:transition-none motion-reduce:after:transition-none dark:peer-checked:after:bg-pop"
      />
    </label>
  );
}
