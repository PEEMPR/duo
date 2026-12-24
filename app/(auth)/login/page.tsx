import Link from "next/link";
import { ActionForm } from "@/components/auth-form";
import { AuthPaper, AuthScene } from "@/components/auth/scene";
import { loginAction } from "@/app/actions";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <AuthScene emblem>
      <AuthPaper title="กลับบ้านแล้ว" description="ยินดีต้อนรับกลับมานะ">
        <ActionForm
          action={loginAction}
          hidden={next ? { next } : undefined}
          submit="เข้าสู่ระบบ"
          fields={[
            { name: "email", label: "อีเมล", type: "email", autoComplete: "email" },
            { name: "password", label: "รหัสผ่าน", type: "password", autoComplete: "current-password" },
          ]}
        />
        <p className="text-center text-sm text-muted-foreground">
          ยังไม่มีบัญชี?{" "}
          <Link className="inline-flex min-h-11 items-center font-semibold text-foreground underline underline-offset-4 hover:decoration-2" href={next ? `/signup?next=${encodeURIComponent(next)}` : "/signup"}>
            สมัครสมาชิก
          </Link>
        </p>
      </AuthPaper>
    </AuthScene>
  );
}
