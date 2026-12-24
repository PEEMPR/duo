import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarHeart, HeartPulse, ListChecks, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HouseIllustration } from "@/components/auth/house";
import { currentUser } from "@/lib/server";

// ทุกหน้าอ่าน cookie/ข้อมูลสด ห้าม prerender
export const dynamic = "force-dynamic";

const FEATURES = [
  { icon: CalendarHeart, title: "ปฏิทินร่วม", text: "นัดเดตและวันสำคัญ" },
  { icon: ListChecks, title: "รายการร่วม", text: "แบ่งงานกันทำ" },
  { icon: HeartPulse, title: "เช็กอินรายวัน", text: "เห็นเมื่อตอบครบคู่" },
  { icon: Target, title: "แผนร่วมกัน", text: "ทริปและเป้าหมาย" },
];

export default async function Home() {
  const user = await currentUser();
  if (user) redirect(user.coupleId ? "/dashboard" : "/onboarding");
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-8 px-6 pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] md:max-w-4xl md:grid md:grid-cols-2 md:items-center md:gap-x-12 md:gap-y-8 md:px-10">
      <div className="flex min-w-0 flex-col gap-3">
        <h1 className="text-3xl leading-snug font-bold break-words md:text-4xl">ดูแลความสัมพันธ์ และจัดชีวิตร่วมกันในที่เดียว</h1>
        <p className="text-sm text-muted-foreground">ใช้ได้ทั้งบนมือถือ (ติดตั้งลงหน้าจอได้) บนเว็บ และสั่งงานผ่าน Claude ด้วย MCP</p>
      </div>
      <HouseIllustration className="mx-auto w-full max-w-[20rem] md:col-start-2 md:row-span-3 md:row-start-1 md:max-w-none" />
      <ul className="grid grid-cols-1 gap-5 min-[380px]:grid-cols-2 min-[380px]:gap-x-3">
        {FEATURES.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex min-w-0 gap-2.5">
            <Icon className="mt-0.5 size-6 shrink-0" aria-hidden />
            <span className="min-w-0">
              <strong className="block text-base leading-snug font-bold">{title}</strong>
              <span className="text-sm text-muted-foreground">{text}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="grid grid-cols-2 gap-2.5">
        <Button asChild size="lg" variant="outline" className="h-auto min-h-14 rounded-[18px] bg-card text-[17px] font-semibold">
          <Link href="/login">เข้าสู่ระบบ</Link>
        </Button>
        <Button asChild size="lg" className="h-auto min-h-14 rounded-[18px] text-[17px] font-semibold">
          <Link href="/signup">เริ่มใช้งาน</Link>
        </Button>
      </div>
    </main>
  );
}
