import Link from "next/link";
import { Plus } from "lucide-react";
import { addMilestoneAction, deletePlanAction, planStatusAction, toggleMilestoneAction } from "@/app/actions";
import { ConfirmDelete } from "@/components/confirm-delete";
import { PlanJar } from "@/components/home/plan-jar";
import { TaskButton } from "@/components/home/task-button";
import { WoodShelf } from "@/components/home/wood-shelf";
import { PageHeader } from "@/components/page-header";
import { EditStep } from "@/components/plans/edit-step";
import { STATUS } from "@/components/plans/status";
import { StatusButtons } from "@/components/plans/status-buttons";
import { RoomPage } from "@/components/room-page";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getPlans } from "@/lib/core";
import { db, requireActor } from "@/lib/server";
import { daysBetween, formatDateTh, todayIn } from "@/lib/time";
import { cn } from "@/lib/utils";

type Plan = Awaited<ReturnType<typeof getPlans>>[number];

const doneCount = (p: Plan) => p.milestones.filter((m) => m.done).length;

export default async function PlansPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const { actor } = await requireActor();
  const [{ p: picked }, plans] = await Promise.all([searchParams, getPlans(db(), actor)]);
  const plan = plans.find((p) => p.id === picked) ?? plans[0];
  const others = plans.filter((p) => p.id !== plan?.id);
  // ชั้นละ 2 โหล
  const shelves = Array.from({ length: Math.ceil(others.length / 2) }, (_, i) => others.slice(i * 2, i * 2 + 2));

  return (
    <RoomPage
      wide={shelves.length > 0}
      floor={
        <Button asChild size="lg" className="w-full md:ml-auto md:max-w-xs">
          <Link href="/plans/new"><Plus aria-hidden /> สร้างแผนใหม่</Link>
        </Button>
      }
    >
      {/* ปุ่มลบอยู่นอก PageHeader ไม่ให้ตกบรรทัดที่จอแคบ */}
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <PageHeader back={{ href: "/dashboard", label: "กลับหน้าแรก" }} title="แผนของเรา" description="ทำเสร็จหนึ่งขั้น ได้หนึ่งเหรียญ" />
        </div>
        {plan && <ConfirmDelete key={plan.id} action={deletePlanAction} id={plan.id} label="ลบแผน" title={`ลบแผน "${plan.title}" ไหม`} />}
      </div>

      {/* จอคอม: ชั้นโหลอยู่ซ้าย แผนที่เปิดอยู่ขวา */}
      <div className={cn(shelves.length > 0 && "grid grid-cols-1 items-start lg:grid-cols-[1fr_1.35fr] lg:gap-10 [&>*]:min-w-0")}>
        {plan ? (
          <div><SelectedPlan key={plan.id} plan={plan} today={todayIn(actor.tz)} /></div>
        ) : (
          <div>
            <div className="flex justify-center">
              <PlanJar done={0} total={0} className="w-32" />
            </div>
            <WoodShelf />
            <p className="mt-4 text-center text-sm">ยังไม่มีแผน ลองสร้างแผนแรกด้วยกันนะ</p>
          </div>
        )}

        {shelves.length > 0 && (
          <section aria-label="แผนอื่น" className="mt-8 flex flex-col gap-6 lg:order-first lg:mt-6">
            {shelves.map((row) => (
              <div key={row[0].id}>
                <ul className="grid grid-cols-2 items-end gap-3 px-2">
                  {row.map((p) => <ShelfJar key={p.id} plan={p} />)}
                </ul>
                <WoodShelf />
              </div>
            ))}
          </section>
        )}
      </div>
    </RoomPage>
  );
}

function SelectedPlan({ plan, today }: { plan: Plan; today: string }) {
  const total = plan.milestones.length;
  const done = doneCount(plan);
  const left = plan.targetDate && plan.status !== "done" ? daysBetween(today, plan.targetDate) : null;
  return (
    <>
      <div className="flex items-end gap-4 px-3">
        <PlanJar done={done} total={total} ghost className="w-28 min-[360px]:w-32" />
        <div className="min-w-0 flex-1 self-center text-sm">
          <h2 className="line-clamp-3 text-xl leading-snug font-bold break-words">{plan.title}</h2>
          {plan.targetDate && <p className="mt-1">เป้าหมาย {formatDateTh(plan.targetDate, { day: "numeric", month: "short", year: "numeric" })}</p>}
          {left !== null && <p>{left > 0 ? `อีก ${left} วัน` : left === 0 ? "วันนี้" : `เลยมา ${-left} วัน`}</p>}
          <p className="mt-2 font-bold">{total ? `ได้ ${done} จาก ${total} เหรียญ` : "ยังไม่มีขั้นตอน"}</p>
          <p>{STATUS[plan.status]}</p>
        </div>
      </div>
      <WoodShelf />

      <div className="mx-2 mt-2 flex flex-col gap-2 bg-card px-4 py-3 text-card-foreground shadow-paper">
        {plan.description && <p className="text-sm break-words whitespace-pre-wrap">{plan.description}</p>}
        {total > 0 && (
          // ชื่อขั้นตอนยาวให้เห็นครบ ไม่ตัดท้าย
          <ul aria-label="ขั้นตอน" className="[&_.line-clamp-2]:line-clamp-none">
            {plan.milestones.map((m) => (
              <li key={m.id} className="flex items-center gap-1">
                <form action={toggleMilestoneAction} className="min-w-0 flex-1">
                  <input type="hidden" name="id" value={m.id} />
                  <input type="hidden" name="done" value={m.done ? "0" : "1"} />
                  <TaskButton text={m.title} done={m.done} sub={m.dueDate ? formatDateTh(m.dueDate) : undefined} />
                </form>
                <EditStep id={m.id} title={m.title} />
              </li>
            ))}
          </ul>
        )}
        <form action={addMilestoneAction} className="flex items-center gap-2">
          <input type="hidden" name="planId" value={plan.id} />
          <Input name="title" aria-label="ขั้นตอนใหม่" placeholder="เพิ่มขั้นตอน" required maxLength={200} />
          {/* ระหว่างบันทึกเหลือแค่ตัวหมุน */}
          <SubmitButton size="icon" variant="secondary" aria-label="เพิ่มขั้นตอน" className="[&>svg+svg]:hidden">
            <Plus aria-hidden />
          </SubmitButton>
        </form>
      </div>

      <section aria-labelledby="status-title" className="mx-2 mt-6">
        <h2 id="status-title" className="mb-2 text-lg font-bold">สถานะ</h2>
        <form action={planStatusAction} className="bg-card p-3 text-card-foreground shadow-paper-sm">
          <input type="hidden" name="id" value={plan.id} />
          <StatusButtons current={plan.status} />
        </form>
      </section>
    </>
  );
}

/** โหลเล็กบนชั้น: แตะเพื่อเปิดแผนนั้นด้านบน */
function ShelfJar({ plan }: { plan: Plan }) {
  const total = plan.milestones.length;
  const done = doneCount(plan);
  const finished = plan.status === "done";
  return (
    <li className="min-w-0">
      <Link href={`/plans?p=${plan.id}`} className="flex min-h-11 items-end gap-2 rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring">
        {/* สำเร็จแล้วจางเฉพาะโหล ตัวหนังสือยังชัด */}
        <PlanJar done={done} total={total} className={cn("w-12 min-[360px]:w-14", finished && "opacity-60")} />
        <span className="min-w-0 flex-1 pb-1.5 text-sm leading-snug">
          <strong className={cn("line-clamp-2 break-words", finished && "font-medium")}>{plan.title}</strong>
          <span className="block">{finished ? "สำเร็จแล้ว" : done ? `${done} จาก ${total}` : "ยังไม่เริ่ม"}</span>
        </span>
      </Link>
    </li>
  );
}
