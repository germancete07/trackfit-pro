"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  initialSessionState, mergeDraft, parseDraft, toLogPayload,
  type Draft, type ExerciseState, type SessionState, type TrainingExercise,
} from "@/lib/trainingLog";

export type SaveStatus = "saved" | "saving" | "pending";

const DEBOUNCE_MS = 400;
const MAX_RETRY_MS = 30_000;

type SaveExercise = (exercise: TrainingExercise, state: ExerciseState) => Promise<boolean>;

interface Options {
  sessionId: string;
  studentId: string;
  exercises: TrainingExercise[];
  /** Reemplazable en pruebas y en la demo de la landing */
  save?: SaveExercise;
}

/**
 * Estado del registro con guardado automático. Cada cambio queda primero en
 * localStorage y después se envía; si falla la red se reintenta solo, y al
 * recargar se recupera lo que no llegó al servidor.
 */
export function useSessionLog({ sessionId, studentId, exercises, save }: Options) {
  const draftKey = `tf-session-${studentId}-${sessionId}`;
  const [state, setState] = useState<SessionState>(() => initialSessionState(exercises));
  const [status, setStatus] = useState<SaveStatus>("saved");

  const stateRef = useRef(state);
  const dirtyRef = useRef(new Set<string>());
  const recordsRef = useRef(new Set<string>());
  const runningRef = useRef<Promise<boolean> | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();
  const failuresRef = useRef(0);
  const closedRef = useRef(false);
  const mountedRef = useRef(true);

  const saveOne = useCallback<SaveExercise>(async (exercise, exState) => {
    if (save) return save(exercise, exState);
    try {
      const { error } = await createClient().from("exercise_logs").upsert({
        exercise_id: exercise.id,
        student_id: studentId,
        session_id: sessionId,
        ...toLogPayload(exercise, exState),
        logged_at: new Date().toISOString(),
      }, { onConflict: "exercise_id,student_id" });
      if (error) console.error("[useSessionLog] No se pudo guardar:", error.message);
      return !error;
    } catch {
      return false;
    }
  }, [save, sessionId, studentId]);

  const persist = useCallback(() => {
    if (closedRef.current) return;
    const draft: Draft = {
      state: stateRef.current,
      dirty: Array.from(dirtyRef.current),
      records: Array.from(recordsRef.current),
    };
    try { localStorage.setItem(draftKey, JSON.stringify(draft)); } catch {}
  }, [draftKey]);

  /** Envía todo lo pendiente, de a un ejercicio. Devuelve true si no quedó nada sin guardar. */
  const flush = useCallback((): Promise<boolean> => {
    clearTimeout(timerRef.current);
    if (runningRef.current) return runningRef.current;

    const run = async (): Promise<boolean> => {
      while (dirtyRef.current.size > 0) {
        const id = dirtyRef.current.values().next().value as string;
        const exercise = exercises.find(e => e.id === id);
        dirtyRef.current.delete(id);
        if (!exercise) continue;
        setStatus("saving");
        if (!(await saveOne(exercise, stateRef.current[id]))) {
          dirtyRef.current.add(id);
          persist();
          setStatus("pending");
          failuresRef.current++;
          // Una instancia desmontada no reintenta: pisaría lo que se cargue después
          if (!mountedRef.current) return false;
          const wait = Math.min(2000 * 2 ** (failuresRef.current - 1), MAX_RETRY_MS);
          timerRef.current = setTimeout(() => { void flushRef.current(); }, wait);
          return false;
        }
        failuresRef.current = 0;
        persist();
      }
      setStatus("saved");
      return true;
    };
    runningRef.current = run().finally(() => { runningRef.current = null; });
    return runningRef.current;
  }, [exercises, persist, saveOne]);

  const flushRef = useRef(flush);
  flushRef.current = flush;

  const update = useCallback((exerciseId: string, change: (s: ExerciseState) => ExerciseState, options?: { save?: boolean }) => {
    const next = { ...stateRef.current, [exerciseId]: change(stateRef.current[exerciseId]) };
    stateRef.current = next;
    setState(next);
    if (options?.save) {
      dirtyRef.current.add(exerciseId);
      setStatus("saving");
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => { void flushRef.current(); }, DEBOUNCE_MS);
    }
    persist();
  }, [persist]);

  /** true solo la primera vez por ejercicio: evita anunciar dos veces el mismo récord. */
  const claimRecord = useCallback((exerciseId: string): boolean => {
    if (recordsRef.current.has(exerciseId)) return false;
    recordsRef.current.add(exerciseId);
    persist();
    return true;
  }, [persist]);

  const clearDraft = useCallback(() => {
    closedRef.current = true;
    try { localStorage.removeItem(draftKey); } catch {}
  }, [draftKey]);

  // Recuperar lo que no llegó al servidor (después de hidratar: localStorage no existe en SSR)
  useEffect(() => {
    closedRef.current = false;
    mountedRef.current = true;
    let raw: string | null = null;
    try { raw = localStorage.getItem(draftKey); } catch {}
    const draft = parseDraft(raw, exercises);
    if (draft) {
      const merged = mergeDraft(stateRef.current, draft);
      stateRef.current = merged;
      setState(merged);
      draft.records.forEach(id => recordsRef.current.add(id));
      draft.dirty.forEach(id => dirtyRef.current.add(id));
      if (dirtyRef.current.size > 0) void flushRef.current();
    }

    const retry = () => { if (dirtyRef.current.size > 0) void flushRef.current(); };
    const onVisibility = () => retry();
    window.addEventListener("online", retry);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("online", retry);
      document.removeEventListener("visibilitychange", onVisibility);
      // Al salir de la pantalla se intenta enviar lo último; si no llega, queda en el borrador
      retry();
      mountedRef.current = false;
      clearTimeout(timerRef.current);
    };
    // exercises viene del servidor una sola vez por carga
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftKey]);

  return { state, stateRef, status, update, flush, claimRecord, clearDraft };
}
