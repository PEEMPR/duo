import Link from "next/link";
import { Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";
import { requireActor } from "@/lib/server";
import { APP_VERSION, parseChangelog } from "@/lib/version";
import changelog from "@/CHANGELOG.md?raw";

export default async function WhatsNewPage() {
  await requireActor();
  const sections = parseChangelog(changelog);
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="มีอะไรใหม่" description={`เวอร์ชันที่ใช้อยู่: ${APP_VERSION}`} />
      <Link href="/settings" className="text-sm text-primary underline-offset-4 hover:underline">← ตั้งค่า</Link>
      {sections.map((s, i) => (
        <Card key={s.title}>
          <CardHeader>
            <CardTitle>
              <Sparkles className="size-4 text-primary" /> {s.pending ? "รอ deploy" : s.title}
              {!s.pending && i === sections.findIndex((x) => !x.pending) && (
                <span className="ml-2 rounded-full bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary">ล่าสุด</span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
              {s.items.map((t) => <li key={t}>{t}</li>)}
            </ul>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
