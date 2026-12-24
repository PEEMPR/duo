import { cn } from "@/lib/utils";

/** กล่องกระดาษวางบนพื้นไม้ (หน้าตั้งค่าพื้นที่) */
export function CardboardBox({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 150 112" className={cn("block h-28 w-auto shrink-0", className)} aria-hidden focusable="false">
      <path d="M0 0H150L136 26H14Z" className="fill-[var(--wood)]" />
      <rect x="14" y="26" width="122" height="86" className="fill-[color-mix(in_srgb,var(--wood)_60%,var(--card))]" />
      <rect x="62" y="26" width="26" height="86" className="fill-note" />
    </svg>
  );
}
