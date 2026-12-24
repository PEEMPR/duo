import { notFound } from "next/navigation";
import { Lock, Pin, Users } from "lucide-react";
import { deleteNoteAction, saveNoteAction } from "@/app/actions";
import { ConfirmDelete } from "@/components/confirm-delete";
import { NoteForm, NoteSaving, SaveButton } from "@/components/notes/note-form";
import { BackButton } from "@/components/page-header";
import { PetSprite } from "@/components/pet/pet-sprite";
import { RoomPage } from "@/components/room-page";
import { getCouple, getNote, NotFoundError } from "@/lib/core";
import { getCharacters } from "@/lib/core/characters";
import { db, requireActor } from "@/lib/server";
import { formatDateTh, formatTime, isoToLocalYmd } from "@/lib/time";
import { cn } from "@/lib/utils";

const VISIBILITY = [
  { value: "shared", label: "เห็นทั้งคู่", Icon: Users },
  { value: "private", label: "เห็นแค่เรา", Icon: Lock },
] as const;

export default async function NotePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const { id } = await params;
  const { saved } = await searchParams;
  const { actor } = await requireActor();
  const isNew = id === "new";
  const note = isNew ? null : await getNote(db(), actor, id).catch((e) => (e instanceof NotFoundError ? undefined : Promise.reject(e)));
  if (note === undefined) notFound();
  const [couple, characters] = await Promise.all([getCouple(db(), actor), getCharacters(db(), actor).catch(() => null)]);
  const mine = !note || note.authorId === actor.userId;
  const author = couple.members.find((m) => m.id === note?.authorId)?.name;

  return (
    <NoteSaving action={saveNoteAction}>
      <RoomPage
        floor={
          <div className="flex w-full min-w-0 flex-col gap-3 md:flex-row-reverse md:items-end">
            <PetSprite character={characters?.partner?.character ?? characters?.me ?? null} mood="happy" pose="stand" size={88} className="shrink-0 self-end" />
            <div className="flex min-w-0 flex-1 items-stretch gap-3">
              <label className="relative flex shrink-0 cursor-pointer">
                <input type="checkbox" name="pinned" form="note-form" defaultChecked={note?.pinned} className="peer sr-only" />
                <span className="flex min-h-14 items-center gap-2 rounded-[1.125rem] bg-card px-5 text-base font-semibold text-card-foreground peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring">
                  <Pin className="size-4" aria-hidden /> ปักไว้
                </span>
              </label>
              <SaveButton className="min-w-0 flex-1" />
            </div>
          </div>
        }
      >
        {/* หัวหน้าเพจทำเอง เพราะ "บันทึกแล้ว" ต้องมี role=status และปุ่มลบมีฟอร์มของตัวเอง */}
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <BackButton href="/notes" label="กลับไปหน้าบันทึก" />
            <div className="min-w-0 text-sm text-muted-foreground">
              <h1 className="text-2xl leading-tight font-bold text-foreground">{isNew ? "เขียนบันทึก" : "บันทึก"}</h1>
              {saved ? (
                <p role="status" className="mt-0.5">บันทึกแล้ว</p>
              ) : (
                <p className="mt-0.5">
                  {note
                    ? `แก้ล่าสุด ${formatDateTh(isoToLocalYmd(note.updatedAt, actor.tz), { day: "numeric", month: "short", year: "numeric" })} ${formatTime(note.updatedAt, actor.tz)}`
                    : "ถึงเราทั้งคู่ หรือเก็บไว้คนเดียวก็ได้"}
                </p>
              )}
              {!mine && <p className="break-words">เขียนโดย {author}</p>}
            </div>
          </div>
          {note && mine && <ConfirmDelete action={deleteNoteAction} id={note.id} label="ลบบันทึกนี้" title="ลบบันทึกนี้ไหม" />}
        </div>

        <NoteForm className="flex flex-col gap-5">
          {note && <input type="hidden" name="id" value={note.id} />}
          {/* กระดาษมีเส้นบรรทัด · เส้นของข้อความสูงเท่า leading-9 */}
          <div className="relative rounded-sm bg-card pb-4 text-card-foreground shadow-paper">
            <span aria-hidden className={cn("absolute -top-2.5 left-1/2 size-5 -translate-x-1/2 rounded-full", note?.pinned ? "bg-pop-deep" : "bg-(--ring)")}>
              <span className="absolute top-1 left-1 size-1.5 rounded-full bg-white/70" />
            </span>
            <div aria-hidden className="h-8 border-b-2 border-border" />
            <input
              name="title"
              defaultValue={note?.title}
              required
              maxLength={200}
              aria-label="หัวข้อ"
              placeholder="หัวข้อ"
              className="block h-14 w-full min-w-0 border-b-2 border-border bg-transparent px-4 text-xl font-bold outline-none placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset"
            />
            <textarea
              name="body"
              defaultValue={note?.body}
              aria-label="ข้อความ"
              placeholder="เขียนอะไรก็ได้"
              className="block field-sizing-content min-h-[20.25rem] w-full resize-none bg-transparent bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_calc(2.25rem-2px),var(--border)_calc(2.25rem-2px),var(--border)_2.25rem)] bg-local px-4 text-base leading-9 outline-none placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset"
            />
          </div>

          {/* คนที่ไม่ได้เขียนเปลี่ยนการมองเห็นไม่ได้ */}
          {mine && (
            <fieldset className="min-w-0">
              <legend className="sr-only">ใครเห็นได้บ้าง</legend>
              <div className="grid grid-cols-2 gap-1 rounded-2xl bg-card p-1.5 text-card-foreground shadow-paper-sm">
                {VISIBILITY.map(({ value, label, Icon }) => (
                  <label key={value} className="relative flex min-w-0 cursor-pointer">
                    <input type="radio" name="visibility" value={value} defaultChecked={(note?.visibility ?? "shared") === value} className="peer sr-only" />
                    <span className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-2 text-sm font-semibold peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring">
                      <Icon className="size-4 shrink-0" aria-hidden /> {label}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
        </NoteForm>
      </RoomPage>
    </NoteSaving>
  );
}
