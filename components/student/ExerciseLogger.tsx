"use client";

import { ArrowLeft, BatteryLow, Check, CloudOff, MessageCircle, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { finishSessionAction, notifyPRAction, saveSessionNoteAction } from "@/app/dashboard/my-sessions/actions";
import { useTimer } from "@/components/shared/TimerContext";
import { useToast } from "@/components/shared/ToastProvider";
import { SessionComplete } from "@/components/student/SessionComplete";
import { ExerciseCard } from "@/components/training/ExerciseCard";
import { useSessionLog, type SaveStatus } from "@/components/training/useSessionLog";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { Sheet } from "@/components/ui/Sheet";
import { Textarea } from "@/components/ui/Textarea";
import { averageRpe, bestMark, exerciseKey, formatMark, isRecord, setsVolume } from "@/lib/metrics";
import {
  checkSet, isExerciseDone, stateSets, type PreviousMarks, type SetState, type TrainingExercise,
} from "@/lib/trainingLog";
import type { Session } from "@/lib/types";
import { getYoutubeEmbedUrl } from "@/lib/utils";

const DEFAULT_REST_SECONDS = 90;

const GROUP_COLORS: Record<string, string> = {
  A: "#8b5cf6", B: "#14b8a6", C: "#f97316", D: "#f59e0b", E: "#ec4899", F: "#3b82f6", G: "#84cc16", H: "#06b6d4",
};

interface Block {
  group: string | null;
  exercises: TrainingExercise[];
}

function buildBlocks(exercises: TrainingExercise[]): Block[] {
  const blocks: Block[] = [];
  for (const ex of exercises) {
    const last = blocks[blocks.length - 1];
    if (ex.superset_group && last?.group === ex.superset_group) last.exercises.push(ex);
    else blocks.push({ group: ex.superset_group || null, exercises: [ex] });
  }
  return blocks;
}

function formatSessionDate(date: string | null): string {
  if (!date) return "";
  const text = new Date(date + "T12:00:00").toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

interface Props {
  session: Session;
  exercises: TrainingExercise[];
  studentId: string;
  routineDayName?: string | null;
  previousMarks: PreviousMarks;
}

export function ExerciseLogger({ session, exercises, studentId, routineDayName, previousMarks }: Props) {
  const router = useRouter();
  const { showToast } = useToast();
  const { start: startTimer, dismiss: dismissTimer } = useTimer();
  const { state, stateRef, status, update, flush, claimRecord, clearDraft } = useSessionLog({
    sessionId: session.id, studentId, exercises,
  });

  const blocks = useMemo(() => buildBlocks(exercises), [exercises]);
  const [expandedId, setExpandedId] = useState<string | null>(
    () => exercises.find(ex => !isExerciseDone(state[ex.id]))?.id ?? null
  );
  const [videoId, setVideoId] = useState<string | null>(null);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [finished, setFinished] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState(session.student_note ?? "");
  const [savingNote, setSavingNote] = useState(false);

  // Pantalla completa: oculta la navegación mientras se entrena
  useEffect(() => {
    document.body.classList.add("training-active");
    return () => document.body.classList.remove("training-active");
  }, []);

  const previousOf = (ex: TrainingExercise) => previousMarks[exerciseKey(ex.name)];
  const hasRecord = (ex: TrainingExercise) =>
    isRecord(bestMark(stateSets(ex, state[ex.id])), previousOf(ex)?.best ?? null);

  const totalSets = exercises.reduce((n, ex) => n + state[ex.id].sets.length, 0);
  const doneSets = exercises.reduce((n, ex) => n + state[ex.id].sets.filter(s => s.checked).length, 0);
  const doneExercises = exercises.filter(ex => isExerciseDone(state[ex.id])).length;
  const isCompleted = session.status === "completed";

  function labelFor(ex: TrainingExercise): string {
    if (!ex.superset_group) return String(exercises.indexOf(ex) + 1);
    const group = exercises.filter(e => e.superset_group === ex.superset_group);
    return `${ex.superset_group}${group.indexOf(ex) + 1}`;
  }

  function handleChange(ex: TrainingExercise, index: number, patch: Partial<SetState>) {
    const current = stateRef.current[ex.id];
    const wasChecked = current.sets[index].checked;
    const sets = current.sets.map((set, i) => (i === index ? { ...set, ...patch } : set));
    // Corregir una serie tildada la guarda; si el valor queda inválido, se destilda
    if (wasChecked && !checkSet(ex, { ...current, sets }, index, undefined, false).ok) {
      sets[index] = { ...sets[index], checked: false };
    }
    update(ex.id, s => ({ ...s, sets }), { save: wasChecked });
  }

  function handleChecked(ex: TrainingExercise, index: number, set: SetState) {
    update(ex.id, s => ({ ...s, sets: s.sets.map((old, i) => (i === index ? set : old)) }), { save: true });
    if (!set.checked) return;

    // En una superserie se descansa al terminar la vuelta, no entre ejercicios
    const block = blocks.find(b => b.exercises.includes(ex))!;
    const isLastOfRound = block.exercises[block.exercises.length - 1] === ex;
    if (isLastOfRound) startTimer(ex.rest_seconds ?? DEFAULT_REST_SECONDS);

    const current = stateRef.current;
    const mark = bestMark(stateSets(ex, current[ex.id]));
    if (mark && isRecord(mark, previousOf(ex)?.best ?? null) && claimRecord(ex.id)) {
      showToast(`Nuevo récord en ${ex.name}: ${formatMark(mark)}`);
      void notifyPRAction(ex.name, formatMark(mark));
    }

    if (block.group && block.exercises.length > 1) {
      // Seguir la vuelta: abrir el próximo del grupo que todavía tenga esta serie
      const order = block.exercises.indexOf(ex);
      const rest = [...block.exercises.slice(order + 1), ...block.exercises.slice(0, order)];
      const nextInGroup = rest.find(e => !isExerciseDone(current[e.id]));
      if (nextInGroup) return setExpandedId(nextInGroup.id);
    }
    if (isExerciseDone(current[ex.id])) {
      setExpandedId(exercises.find(e => !isExerciseDone(current[e.id]))?.id ?? null);
    }
  }

  async function finish() {
    if (finishing) return;
    setFinishing(true);
    const saved = await flush();
    if (!saved) {
      setFinishing(false);
      showToast("Hay series sin guardar. Revisá tu conexión y probá de nuevo.", "error");
      return;
    }
    try {
      const result = await finishSessionAction(session.id);
      if (result && "error" in result && result.error) {
        showToast(result.error, "error");
        return;
      }
      clearDraft();
      dismissTimer();
      setConfirmFinish(false);
      setFinished(true);
    } catch {
      showToast("No pudimos terminar la sesión. Revisá tu conexión y probá de nuevo.", "error");
    } finally {
      setFinishing(false);
    }
  }

  async function saveNote() {
    if (savingNote) return;
    setSavingNote(true);
    try {
      const result = await saveSessionNoteAction(session.id, note);
      if (result && "error" in result && result.error) { showToast(result.error, "error"); return; }
      setNoteOpen(false);
      showToast("Nota guardada. Tu profe la va a ver con esta sesión.", "success");
    } catch {
      showToast("No pudimos guardar la nota. Revisá tu conexión.", "error");
    } finally {
      setSavingNote(false);
    }
  }

  const video = exercises.find(ex => ex.id === videoId);
  const videoUrl = (ex: TrainingExercise) =>
    getYoutubeEmbedUrl(ex.youtube_url ?? ex.exercise_library?.youtube_url ?? "");

  return (
    <div className="min-h-dvh bg-canvas pb-40 text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-canvas/95 px-2 pb-3 pt-[calc(0.5rem+env(safe-area-inset-top))]">
        <div className="mx-auto flex max-w-2xl items-center gap-1">
          <IconButton label="Volver" onClick={() => router.push("/dashboard/my-sessions")}>
            <ArrowLeft className="h-5 w-5" aria-hidden />
          </IconButton>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-bold leading-tight">{routineDayName ?? session.name}</h1>
            <p className="truncate text-sm text-ink-muted">{formatSessionDate(session.scheduled_date)}</p>
          </div>
          <SaveIndicator status={status} onRetry={() => void flush()} />
        </div>
        <div className="mx-auto mt-2 flex max-w-2xl items-center gap-3 px-2">
          <div
            role="progressbar" aria-label="Series completadas" aria-valuemin={0} aria-valuemax={totalSets} aria-valuenow={doneSets}
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/10"
          >
            <div className="h-full rounded-full bg-success transition-[width] duration-300"
              style={{ width: `${totalSets > 0 ? (doneSets / totalSets) * 100 : 0}%` }} />
          </div>
          <span className="text-sm font-semibold tabular-nums text-ink-muted">{doneSets}/{totalSets}</span>
        </div>
      </header>

      <div className="mx-auto flex max-w-2xl flex-col gap-3 px-3 pt-3">
        {session.is_deload && (
          <p className="flex items-center gap-2 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">
            <BatteryLow className="h-5 w-5 flex-shrink-0" aria-hidden />
            Semana de descarga: los pesos sugeridos son el 60% de tu última marca.
          </p>
        )}

        {exercises.length === 0 && (
          <p className="py-12 text-center text-ink-muted">Esta sesión todavía no tiene ejercicios.</p>
        )}

        {blocks.map((block, i) => {
          const isGroup = block.group !== null && block.exercises.length > 1;
          const color = block.group ? GROUP_COLORS[block.group] : undefined;
          return (
            <div key={i} className="flex flex-col gap-2">
              {isGroup && (
                <div className="flex items-center gap-2 px-1 pt-2 text-sm">
                  <span className="h-4 w-1 rounded-full" style={{ background: color }} aria-hidden />
                  <span className="font-semibold text-ink">
                    {block.exercises.length >= 3 ? "Circuito" : "Superserie"} {block.group}
                  </span>
                  <span className="text-ink-muted">Descansá al terminar la vuelta</span>
                </div>
              )}
              {block.exercises.map(ex => (
                <ExerciseCard
                  key={ex.id}
                  exercise={ex}
                  label={labelFor(ex)}
                  groupColor={isGroup ? color : undefined}
                  state={state[ex.id]}
                  previous={previousOf(ex)}
                  isDeload={session.is_deload}
                  isRecord={hasRecord(ex)}
                  expanded={expandedId === ex.id}
                  hasVideo={!!videoUrl(ex)}
                  noteLabel={session.trainer_id ? "Nota de tu entrenador" : "Técnica"}
                  onToggleExpand={() => setExpandedId(id => (id === ex.id ? null : ex.id))}
                  onOpenVideo={() => setVideoId(ex.id)}
                  onSetChange={(index, patch) => handleChange(ex, index, patch)}
                  onSetChecked={(index, set) => handleChecked(ex, index, set)}
                  onRpe={rpe => update(ex.id, s => ({ ...s, rpe }), { save: stateRef.current[ex.id].sets.some(s => s.checked) })}
                  onInvalid={message => showToast(message, "error")}
                />
              ))}
            </div>
          );
        })}

        <div className="flex flex-col gap-2 pt-3">
          {/* Lo que no entra en los números: un ejercicio cambiado, una molestia.
              Queda disponible también con la sesión cerrada. */}
          <button
            type="button"
            onClick={() => setNoteOpen(true)}
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line text-sm font-semibold text-ink-muted transition-colors hover:border-line-strong hover:text-ink"
          >
            <MessageCircle className="h-4 w-4 flex-shrink-0" aria-hidden />
            {note.trim() ? "Editar la nota para tu profe" : "Dejarle una nota a tu profe"}
          </button>
          {isCompleted ? (
            <Link
              href="/dashboard/my-sessions"
              onClick={() => void flush()}
              className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-line bg-surface text-base font-semibold text-ink"
            >
              <Check className="h-5 w-5 text-success" aria-hidden /> Sesión completada · Volver
            </Link>
          ) : (
            <Button
              size="lg"
              className="w-full"
              disabled={doneSets === 0}
              loading={finishing}
              onClick={() => (doneSets < totalSets ? setConfirmFinish(true) : void finish())}
            >
              Terminar entrenamiento
            </Button>
          )}
        </div>
      </div>

      <Sheet open={!!video} onClose={() => setVideoId(null)} title={video?.name ?? ""}>
        {video && (
          <div className="aspect-video overflow-hidden rounded-xl bg-black">
            <iframe
              src={`${videoUrl(video)}?playsinline=1&rel=0`}
              title={`Técnica de ${video.name}`}
              className="h-full w-full"
              allow="accelerometer; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          </div>
        )}
      </Sheet>

      <Sheet
        open={confirmFinish}
        onClose={() => setConfirmFinish(false)}
        title="¿Terminar el entrenamiento?"
        footer={
          <div className="flex flex-col gap-2">
            <Button size="lg" loading={finishing} onClick={() => void finish()}>Terminar igual</Button>
            <Button size="lg" variant="ghost" onClick={() => setConfirmFinish(false)}>Seguir entrenando</Button>
          </div>
        }
      >
        <p className="text-ink-muted">
          Te {totalSets - doneSets === 1 ? "queda 1 serie" : `quedan ${totalSets - doneSets} series`} sin completar.
          Se guarda solo lo que tildaste.
        </p>
      </Sheet>

      <Sheet
        open={noteOpen}
        onClose={() => setNoteOpen(false)}
        title="Nota para tu profe"
        footer={
          <Button size="lg" className="w-full" loading={savingNote} onClick={() => void saveNote()}>
            Guardar nota
          </Button>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-sm text-ink-muted">
            Contale lo que no entra en los números: si cambiaste un ejercicio, si algo te molestó,
            si tuviste que cortar antes. La va a ver junto a esta sesión.
          </p>
          <Textarea
            label="¿Qué querés contarle?"
            value={note}
            onChange={e => setNote(e.target.value)}
            maxLength={1000}
            rows={5}
            placeholder="Cambié el press plano por mancuernas, me molestaba la muñeca."
          />
        </div>
      </Sheet>

      {finished && (
        <SessionComplete
          sessionName={routineDayName ?? session.name}
          exerciseCount={doneExercises}
          setCount={doneSets}
          volume={setsVolume(exercises.flatMap(ex => stateSets(ex, state[ex.id])))}
          averageRpe={averageRpe(exercises.map(ex => state[ex.id].rpe))}
          records={exercises.filter(hasRecord).map(ex => ({
            name: ex.name, mark: formatMark(bestMark(stateSets(ex, state[ex.id]))!),
          }))}
          onFinish={() => { router.push("/dashboard"); router.refresh(); }}
        />
      )}
    </div>
  );
}

function SaveIndicator({ status, onRetry }: { status: SaveStatus; onRetry: () => void }) {
  if (status === "pending") {
    return (
      <button type="button" onClick={onRetry}
        className="flex h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-warning hover:bg-warning/10">
        <CloudOff className="h-4 w-4" aria-hidden /> Sin guardar
      </button>
    );
  }
  return (
    <span role="status" className="flex h-11 items-center gap-1.5 px-3 text-sm text-ink-muted">
      {status === "saving"
        ? <><RefreshCw className="h-4 w-4 animate-spin" aria-hidden /><span className="sr-only">Guardando</span></>
        : <><Check className="h-4 w-4" aria-hidden /><span className="sr-only">Guardado</span></>}
    </span>
  );
}
