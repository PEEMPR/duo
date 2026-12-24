import Link from "next/link";
import { ActionForm } from "@/components/auth-form";
import { AuthPaper, AuthScene } from "@/components/auth/scene";
import { signupAction } from "@/app/actions";
import { appTz } from "@/lib/server";
import { todayIn } from "@/lib/time";

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <AuthScene>
      <AuthPaper title="สมัครสมาชิก" description="แล้วชวนอีกคนมาอยู่บ้านเดียวกัน">
        <ActionForm
          action={signupAction}
          hidden={next ? { next } : undefined}
          submit="สร้างบัญชี"
          fields={[
            { name: "name", label: "ชื่อเล่น", placeholder: "เช่น ME", autoComplete: "nickname" },
            { name: "birthday", label: "วันเกิด (ไม่ใส่ก็ได้)", type: "date", required: false, max: todayIn(appTz()), autoComplete: "bday", hint: "ใช้ปักหมุดในปฏิทิน ซ่อนได้ทีหลังในตั้งค่า" },
            { name: "email", label: "อีเมล", type: "email", autoComplete: "email" },
            { name: "password", label: "รหัสผ่าน (อย่างน้อย 8 ตัว)", type: "password", autoComplete: "new-password" },
          ]}
        />
        <p className="text-center text-sm text-muted-foreground">
          มีบัญชีแล้ว?{" "}
          <Link className="inline-flex min-h-11 items-center font-semibold text-foreground underline underline-offset-4 hover:decoration-2" href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}>
            เข้าสู่ระบบ
          </Link>
        </p>
      </AuthPaper>
    </AuthScene>
  );
}
