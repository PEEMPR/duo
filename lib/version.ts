// ค่าพวกนี้ถูกแทนที่ตอน build ผ่าน `define` ใน vite.config.ts (scripts/deploy.ps1 เป็นคนตั้ง)
declare const __DUO_VERSION__: string;
declare const __DUO_COMMIT__: string;
declare const __DUO_BUILT_AT__: string;

/** เช่น "2026.12.03-1" · รันเองในเครื่อง = "dev" */
export const APP_VERSION: string = __DUO_VERSION__;
/** commit สั้น ๆ ของโค้ดที่ deploy (อาจว่าง) */
export const APP_COMMIT: string = __DUO_COMMIT__;
/** เวลา build เป็น ISO (อาจว่าง) */
export const APP_BUILT_AT: string = __DUO_BUILT_AT__;

export type ChangelogSection = { title: string; items: string[]; pending: boolean };

export const PENDING_HEADING = "ยังไม่ได้ deploy";

/** แปลง CHANGELOG.md แบบง่าย: "## หัวข้อ" + "- รายการ" */
export function parseChangelog(md: string): ChangelogSection[] {
  const out: ChangelogSection[] = [];
  for (const raw of md.split(/\r?\n/)) {
    const line = raw.trim();
    if (line.startsWith("## ")) {
      const title = line.slice(3).trim();
      out.push({ title, items: [], pending: title === PENDING_HEADING });
    } else if (line.startsWith("- ") && out.length) {
      out[out.length - 1].items.push(line.slice(2).trim());
    }
  }
  return out.filter((s) => s.items.length > 0);
}
