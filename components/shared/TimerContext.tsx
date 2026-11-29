"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, ReactNode } from "react";

export interface TimerState {
  duration: number;
  remaining: number;
  running: boolean;
  done: boolean;
}

interface TimerContextValue {
  timer: TimerState | null;
  start: (seconds: number) => void;
  /** Suma o resta segundos al descanso en curso */
  adjust: (seconds: number) => void;
  pause: () => void;
  resume: () => void;
  dismiss: () => void;
}

/**
 * El descanso se guarda por hora de fin, no por cuenta regresiva: los
 * navegadores frenan setInterval con la pantalla bloqueada o en segundo plano.
 */
interface StoredTimer {
  duration: number;
  endsAt: number | null;
  /** Segundos restantes si está en pausa */
  pausedAt: number | null;
}

const STORAGE_KEY = "tf-rest-timer";
const DONE_VISIBLE_MS = 8000;

const noop = () => {};
const TimerCtx = createContext<TimerContextValue>({
  timer: null, start: noop, adjust: noop, pause: noop, resume: noop, dismiss: noop,
});

export function useTimer() {
  return useContext(TimerCtx);
}

function remainingOf(t: StoredTimer, now: number): number {
  if (t.endsAt === null) return t.pausedAt ?? 0;
  return Math.max(0, Math.ceil((t.endsAt - now) / 1000));
}

function readStored(): StoredTimer | null {
  try {
    const t = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null") as StoredTimer | null;
    if (!t || typeof t.duration !== "number") return null;
    const expired = t.endsAt !== null && t.endsAt + DONE_VISIBLE_MS < Date.now();
    return expired ? null : t;
  } catch {
    return null;
  }
}

export function TimerProvider({ children }: { children: ReactNode }) {
  const [stored, setStored] = useState<StoredTimer | null>(null);
  const [now, setNow] = useState(0);
  const audioRef = useRef<AudioContext | null>(null);
  const announcedRef = useRef<number | null>(null);

  // Un descanso en curso sobrevive a una recarga
  useEffect(() => {
    setNow(Date.now());
    setStored(readStored());
    return () => { void audioRef.current?.close().catch(noop); };
  }, []);

  const update = useCallback((next: StoredTimer | null) => {
    setNow(Date.now());
    setStored(next);
    try {
      if (next) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      else sessionStorage.removeItem(STORAGE_KEY);
    } catch {}
  }, []);

  const playDone = useCallback(() => {
    try { navigator.vibrate?.([200, 100, 200]); } catch {}
    const ctx = audioRef.current;
    if (!ctx) return;
    try {
      [0, 0.35, 0.7].forEach(t => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.3, ctx.currentTime + t);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.28);
        osc.start(ctx.currentTime + t);
        osc.stop(ctx.currentTime + t + 0.3);
      });
    } catch {}
  }, []);

  const start = useCallback((seconds: number) => {
    if (seconds <= 0) return update(null);
    // Los navegadores solo habilitan audio dentro de un gesto: tildar la serie lo es
    try {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!audioRef.current && Ctor) audioRef.current = new Ctor();
      void audioRef.current?.resume().catch(noop);
    } catch {}
    update({ duration: seconds, endsAt: Date.now() + seconds * 1000, pausedAt: null });
  }, [update]);

  const adjust = useCallback((seconds: number) => {
    if (!stored) return;
    const remaining = remainingOf(stored, Date.now()) + seconds;
    if (remaining <= 0) return update(null);
    const duration = Math.max(stored.duration, remaining);
    update(stored.endsAt === null
      ? { duration, endsAt: null, pausedAt: remaining }
      : { duration, endsAt: Date.now() + remaining * 1000, pausedAt: null });
  }, [stored, update]);

  const pause = useCallback(() => {
    if (stored?.endsAt) update({ ...stored, endsAt: null, pausedAt: remainingOf(stored, Date.now()) });
  }, [stored, update]);

  const resume = useCallback(() => {
    if (stored && stored.endsAt === null) {
      update({ ...stored, endsAt: Date.now() + (stored.pausedAt ?? 0) * 1000, pausedAt: null });
    }
  }, [stored, update]);

  const dismiss = useCallback(() => update(null), [update]);

  useEffect(() => {
    if (!stored?.endsAt) return;
    const endsAt = stored.endsAt;
    function tick() {
      const t = Date.now();
      setNow(t);
      if (t < endsAt) return;
      if (announcedRef.current !== endsAt) {
        announcedRef.current = endsAt;
        // Si terminó hace rato (pantalla bloqueada) no suena tarde
        if (t - endsAt < 3000) playDone();
      }
      if (t > endsAt + DONE_VISIBLE_MS) update(null);
    }
    tick();
    const id = setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [stored, playDone, update]);

  const value = useMemo<TimerContextValue>(() => {
    const remaining = stored ? remainingOf(stored, now || Date.now()) : 0;
    const timer = stored && {
      duration: stored.duration,
      remaining,
      running: stored.endsAt !== null && remaining > 0,
      done: stored.endsAt !== null && remaining === 0,
    };
    return { timer, start, adjust, pause, resume, dismiss };
  }, [stored, now, start, adjust, pause, resume, dismiss]);

  return <TimerCtx.Provider value={value}>{children}</TimerCtx.Provider>;
}
