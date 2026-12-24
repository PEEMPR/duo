import { DrawerPage, Paper } from "@/components/settings/drawer-page";
import { requireActor } from "@/lib/server";

export default async function InstallSettingsPage() {
  await requireActor();
  return (
    <DrawerPage title="ติดตั้งบนมือถือ" description="เปิด Duo จากหน้าจอโฮมได้เหมือนแอป">
      <Paper>
        <h2 className="text-base font-bold">iPhone</h2>
        <p className="text-sm">เปิดใน Safari กดปุ่มแชร์ แล้วเลือก “เพิ่มไปยังหน้าจอโฮม”</p>
      </Paper>
      <Paper note>
        <h2 className="text-base font-bold">Android</h2>
        <p className="text-sm">เปิดใน Chrome กดเมนูสามจุด (⋮) แล้วเลือก “ติดตั้งแอป”</p>
      </Paper>
    </DrawerPage>
  );
}
