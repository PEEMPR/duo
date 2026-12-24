import { headers } from "next/headers";
import { CopyButton } from "@/components/settings/copy-button";
import { DrawerPage, Paper } from "@/components/settings/drawer-page";
import { requireActor } from "@/lib/server";

export default async function ConnectSettingsPage() {
  await requireActor();
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const command = `claude mcp add --transport http duo ${origin}/mcp`;

  return (
    <DrawerPage title="เชื่อมกับ Claude" description="ให้ Claude ช่วยดูสรุป เพิ่มนัด เพิ่มรายการ และจดบันทึกให้">
      <Paper>
        <h2 className="text-base font-bold">ที่อยู่สำหรับเชื่อมต่อ (MCP)</h2>
        <div className="flex flex-wrap gap-2">
          <code className="min-w-0 flex-1 basis-40 rounded-xl bg-muted px-3 py-2 font-mono text-sm break-all">{origin}/mcp</code>
          <CopyButton text={`${origin}/mcp`} what="ที่อยู่เชื่อมต่อ" className="ml-auto" />
        </div>
        <ol className="list-decimal space-y-1 pl-5 text-sm break-words">
          <li>ใน Claude เมนูซ้าย กด <strong>Plugins</strong> แล้วกด <strong>Add</strong> เลือก <strong>Add custom connector</strong></li>
          <li>ตั้งชื่อ <strong>Duo</strong> แล้ววางที่อยู่ด้านบน</li>
          <li>ถ้าให้เลือกการยืนยันตัวตน เลือก “Use Claude&apos;s published identity” (ไม่ต้องกรอก Client ID/Secret)</li>
          <li>กด Add แล้ว Connect ล็อกอินบัญชี Duo นี้ แล้วกด “อนุญาต”</li>
          <li>ลองพิมพ์ใน Claude: “สรุปวันนี้ของเราจาก Duo หน่อย”</li>
        </ol>
      </Paper>
      <Paper note className="text-sm">
        <p>บัญชี Claude แบบ Team หรือ Enterprise ให้ Owner เพิ่ม connector ให้องค์กรก่อน แล้วแต่ละคนกด Connect เอง</p>
        <p>บัญชีฟรีเพิ่ม custom connector ได้ 1 ตัว ชื่อเมนูใน Claude อาจเปลี่ยนตามเวอร์ชัน</p>
      </Paper>
      <Paper>
        <h2 className="text-base font-bold">Claude Code</h2>
        <code className="rounded-xl bg-muted px-3 py-2 font-mono text-sm break-all">{command}</code>
        <CopyButton text={command} what="คำสั่ง Claude Code" className="self-start" />
      </Paper>
    </DrawerPage>
  );
}
