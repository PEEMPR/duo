/** ร่องไม้กระดาน (รอยต่อสลับแผ่น) */
export function Planks() {
  return (
    <svg className="absolute inset-0 size-full" aria-hidden focusable="false">
      <pattern id="planks" width="280" height="96" patternUnits="userSpaceOnUse">
        <path d="M0 47H280M0 95H280M90 0V47M230 48V95" stroke="var(--floor-line)" strokeWidth="2" />
      </pattern>
      <rect width="100%" height="100%" fill="url(#planks)" />
    </svg>
  );
}
