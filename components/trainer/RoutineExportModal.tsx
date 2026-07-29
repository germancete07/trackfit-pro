"use client";

import { useRef, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { formatTargetsToReps } from "@/lib/repsParsing";

// Lean, export-only shape — decoupled from the app-wide SessionTemplate type
// so both a full template (routines library) and a partial assignment
// (student profile) can be passed in without over-fetching fields neither
// caller has on hand.
export interface ExportExercise {
  id: string;
  name: string;
  sets: number;
  reps: string;
  target_reps?: number[] | null;
  sort_order: number;
}
export interface ExportDay {
  id: string;
  day_number: number;
  name: string;
  template_exercises?: ExportExercise[];
}
export interface ExportRoutine {
  name: string;
  training_type?: string | null;
  description?: string | null;
  routine_days?: ExportDay[];
  template_exercises?: ExportExercise[];
}

interface Props {
  routine: ExportRoutine;
  trainerName: string;
  studentName?: string;
  onClose: () => void;
}

const TRAINING_TYPE_LABELS: Record<string, string> = {
  adaptacion: "Adaptación", fuerza: "Fuerza", hipertrofia: "Hipertrofia",
  resistencia: "Resistencia", funcional: "Funcional", otro: "Otro",
};

function formatDate(): string {
  return new Date().toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" });
}

/** target_reps wins when present (structured objective); falls back to the
 * legacy free-text `reps` field for routines that predate it — same
 * fallback criterion used across the rest of the app (lib/repsParsing.ts). */
function repsText(ex: ExportExercise): string {
  if (ex.target_reps && ex.target_reps.length > 0) return formatTargetsToReps(ex.target_reps);
  return ex.reps;
}

function sortedDaysOf(routine: ExportRoutine): ExportDay[] {
  return (routine.routine_days ?? []).slice().sort((a, b) => a.day_number - b.day_number);
}

// Font.register only needs to run once per page load, not once per export.
let fontsRegistered = false;

// ── Image content (gradient bg, DOM/html2canvas) — unchanged, richer detail
// for quick WhatsApp sharing. Only the PDF path is scoped down per spec. ──
function ImageContent({ routine, trainerName }: { routine: ExportRoutine; trainerName: string }) {
  const typeLabel = routine.training_type ? TRAINING_TYPE_LABELS[routine.training_type] : null;
  const days = sortedDaysOf(routine);
  const hasMultiDay = days.length > 0;

  return (
    <div style={{
      width: 480,
      background: "linear-gradient(150deg, #534AB7 0%, #7C3AED 60%, #312e81 100%)",
      fontFamily: "system-ui, -apple-system, sans-serif",
      padding: "36px 32px 40px",
      color: "#ffffff",
      boxSizing: "border-box",
    }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
        <div style={{
          width: 44, height: 44, borderRadius: 12,
          background: "rgba(255,255,255,0.15)",
          border: "1.5px solid rgba(255,255,255,0.3)",
          display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
        }}>
          <span style={{ color: "#fff", fontSize: 14, fontWeight: 900, letterSpacing: -0.5 }}>TF</span>
        </div>
        <div>
          <div style={{ fontSize: 16, fontWeight: 900, color: "#fff", lineHeight: 1 }}>TrackFit Pro</div>
          <div style={{ fontSize: 11, color: "rgba(255,255,255,0.6)", marginTop: 2 }}>{trainerName}</div>
        </div>
      </div>

      {/* Routine name */}
      <div style={{
        background: "rgba(255,255,255,0.10)",
        borderRadius: 16, padding: "16px 20px", marginBottom: 20,
        border: "1px solid rgba(255,255,255,0.15)",
      }}>
        <div style={{ fontSize: 22, fontWeight: 900, color: "#fff", lineHeight: 1.2 }}>{routine.name}</div>
        {typeLabel && (
          <span style={{
            display: "inline-block", marginTop: 8,
            fontSize: 11, fontWeight: 700, color: "#fff",
            background: "rgba(255,255,255,0.20)",
            padding: "3px 10px", borderRadius: 20,
          }}>{typeLabel}</span>
        )}
        {routine.description && (
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.7)", marginTop: 8, lineHeight: 1.5 }}>{routine.description}</div>
        )}
        <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", marginTop: 10 }}>{formatDate()}</div>
      </div>

      {/* Days */}
      {hasMultiDay ? (
        days.map(d => {
          const exs = (d.template_exercises ?? []).slice().sort((a, b) => a.sort_order - b.sort_order);
          return (
            <div key={d.id} style={{ marginBottom: 16 }}>
              <div style={{
                fontSize: 11, fontWeight: 800, color: "rgba(255,255,255,0.9)",
                background: "rgba(255,255,255,0.12)",
                padding: "4px 12px", borderRadius: 8, marginBottom: 8,
                display: "inline-block", letterSpacing: 0.5, textTransform: "uppercase",
              }}>
                {d.name || `Día ${d.day_number}`}
              </div>
              {exs.map((ex, idx) => (
                <ImageExerciseRow key={ex.id} ex={ex} idx={idx} />
              ))}
            </div>
          );
        })
      ) : (
        (routine.template_exercises ?? [])
          .slice().sort((a, b) => a.sort_order - b.sort_order)
          .map((ex, idx) => <ImageExerciseRow key={ex.id} ex={ex} idx={idx} />)
      )}

      {/* Footer */}
      <div style={{ marginTop: 24, fontSize: 10, color: "rgba(255,255,255,0.3)", textAlign: "center" }}>
        Generado con TrackFit Pro
      </div>
    </div>
  );
}

function ImageExerciseRow({ ex }: { ex: ExportExercise; idx: number }) {
  return (
    <div style={{
      display: "flex", flexDirection: "column", gap: 2,
      background: "rgba(255,255,255,0.07)",
      border: "1px solid rgba(255,255,255,0.08)",
      borderRadius: 8, padding: "8px 12px",
      marginBottom: 6,
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: "rgba(255,255,255,0.95)", flex: 1 }}>{ex.name}</div>
        <div style={{ fontSize: 12, fontWeight: 700, color: "rgba(196,181,253,0.9)", flexShrink: 0 }}>
          {ex.sets}×{repsText(ex)}
        </div>
      </div>
    </div>
  );
}

// ── Main modal ────────────────────────────────────────────────────────────────
export function RoutineExportModal({ routine, trainerName, studentName, onClose }: Props) {
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [loadingImg, setLoadingImg] = useState(false);
  const imgRef = useRef<HTMLDivElement>(null);

  async function exportPdf() {
    setLoadingPdf(true);
    try {
      const { pdf, Document, Page, View, Text, StyleSheet, Font } = await import("@react-pdf/renderer");

      // Helvetica (the default standard PDF font) only supports StandardEncoding —
      // á/é/í/ó/ú/ñ and even "×" render as garbled boxes. Register a real
      // Unicode-capable font instead (self-hosted, no external font-CDN
      // dependency at request time).
      if (!fontsRegistered) {
        Font.register({
          family: "Inter",
          fonts: [
            { src: "/fonts/Inter-Regular.woff" },
            { src: "/fonts/Inter-Bold.woff", fontWeight: 700 },
          ],
        });
        fontsRegistered = true;
      }

      const styles = StyleSheet.create({
        page: { padding: 36, fontFamily: "Inter", fontSize: 11, color: "#111827" },
        headerRow: { flexDirection: "row", alignItems: "center", marginBottom: 18 },
        logoBox: {
          width: 30, height: 30, borderRadius: 7, backgroundColor: "#534AB7",
          alignItems: "center", justifyContent: "center", marginRight: 10,
        },
        logoText: { color: "#ffffff", fontSize: 11, fontFamily: "Inter", fontWeight: 700 },
        brand: { fontSize: 13, fontFamily: "Inter", fontWeight: 700, color: "#534AB7" },
        trainerLine: { fontSize: 9, color: "#9CA3AF", marginTop: 1 },
        divider: { borderBottomWidth: 1, borderBottomColor: "#E5E7EB", marginBottom: 18 },
        studentLine: { fontSize: 10, color: "#6B7280", marginBottom: 3 },
        routineName: { fontSize: 19, fontFamily: "Inter", fontWeight: 700, color: "#111827" },
        typeBadge: {
          fontSize: 9, fontFamily: "Inter", fontWeight: 700, color: "#534AB7",
          marginTop: 6,
        },
        dateLine: { fontSize: 9, color: "#9CA3AF", marginTop: 10, marginBottom: 18 },
        dayHeader: {
          fontSize: 11, fontFamily: "Inter", fontWeight: 700, color: "#534AB7",
          backgroundColor: "#F5F3FF", paddingVertical: 5, paddingHorizontal: 10,
          borderRadius: 4, marginBottom: 8, marginTop: 14,
        },
        exRow: {
          flexDirection: "row", justifyContent: "space-between", alignItems: "center",
          paddingVertical: 6, paddingHorizontal: 10,
          borderBottomWidth: 0.5, borderBottomColor: "#F3F4F6",
        },
        exName: { fontSize: 10.5, color: "#111827" },
        exMeta: { fontSize: 10.5, fontFamily: "Inter", fontWeight: 700, color: "#534AB7" },
        footer: {
          position: "absolute", bottom: 24, left: 36, right: 36,
          textAlign: "center", fontSize: 8, color: "#D1D5DB",
        },
      });

      const ExerciseRow = ({ ex }: { ex: ExportExercise }) => (
        <View style={styles.exRow}>
          <Text style={styles.exName}>{ex.name}</Text>
          <Text style={styles.exMeta}>{ex.sets} × {repsText(ex)}</Text>
        </View>
      );

      const days = sortedDaysOf(routine);
      const hasMultiDay = days.length > 0;
      const typeLabel = routine.training_type ? TRAINING_TYPE_LABELS[routine.training_type] : null;

      const doc = (
        <Document>
          <Page size="A4" style={styles.page}>
            <View style={styles.headerRow}>
              <View style={styles.logoBox}><Text style={styles.logoText}>TF</Text></View>
              <View>
                <Text style={styles.brand}>TrackFit Pro</Text>
                <Text style={styles.trainerLine}>{trainerName}</Text>
              </View>
            </View>
            <View style={styles.divider} />

            {studentName && <Text style={styles.studentLine}>Alumno: {studentName}</Text>}
            <Text style={styles.routineName}>{routine.name}</Text>
            {typeLabel && <Text style={styles.typeBadge}>{typeLabel}</Text>}
            <Text style={styles.dateLine}>Generado el {formatDate()}</Text>

            {hasMultiDay ? (
              days.map(d => {
                const exs = (d.template_exercises ?? []).slice().sort((a, b) => a.sort_order - b.sort_order);
                return (
                  <View key={d.id} wrap={false}>
                    <Text style={styles.dayHeader}>{d.name || `Día ${d.day_number}`}</Text>
                    {exs.map(ex => <ExerciseRow key={ex.id} ex={ex} />)}
                  </View>
                );
              })
            ) : (
              (routine.template_exercises ?? [])
                .slice().sort((a, b) => a.sort_order - b.sort_order)
                .map(ex => <ExerciseRow key={ex.id} ex={ex} />)
            )}

            <Text style={styles.footer} fixed>Generado con TrackFit Pro</Text>
          </Page>
        </Document>
      );

      const blob = await pdf(doc).toBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${routine.name.replace(/\s+/g, "_")}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error("Error generando PDF:", e);
    }
    setLoadingPdf(false);
  }

  async function exportImage() {
    if (!imgRef.current) return;
    setLoadingImg(true);
    try {
      const { default: html2canvas } = await import("html2canvas");
      const canvas = await html2canvas(imgRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: null,
        logging: false,
      });
      canvas.toBlob(blob => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${routine.name.replace(/\s+/g, "_")}.png`;
        a.click();
        URL.revokeObjectURL(url);
      }, "image/png");
    } catch (e) {
      console.error("Error generando imagen:", e);
    }
    setLoadingImg(false);
  }

  return (
    <Modal title="Exportar rutina" onClose={onClose} maxWidth={420}>
      <div className="flex flex-col gap-4">
        <p className="text-sm text-gray-500">
          Elegí el formato para exportar <strong className="text-gray-800">{routine.name}</strong>
        </p>

        {/* PDF option */}
        <button
          onClick={exportPdf}
          disabled={loadingPdf || loadingImg}
          className="flex items-center gap-4 p-4 rounded-2xl border-2 border-gray-100 hover:border-brand-300 hover:bg-brand-50/40 transition-all text-left disabled:opacity-50"
        >
          <div className="h-11 w-11 rounded-xl bg-red-50 flex items-center justify-center flex-shrink-0">
            <svg className="h-6 w-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-sm font-bold text-gray-900">Exportar como PDF</p>
              {loadingPdf && <span className="text-xs text-brand-500 animate-pulse">Generando…</span>}
            </div>
            <p className="text-xs text-gray-400 mt-0.5">Listo para imprimir o compartir digitalmente</p>
          </div>
          <svg className="h-4 w-4 text-gray-300 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
          </svg>
        </button>

        {/* Image option */}
        <button
          onClick={exportImage}
          disabled={loadingPdf || loadingImg}
          className="flex items-center gap-4 p-4 rounded-2xl border-2 border-gray-100 hover:border-brand-300 hover:bg-brand-50/40 transition-all text-left disabled:opacity-50"
        >
          <div className="h-11 w-11 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: "linear-gradient(135deg, #534AB7, #7C3AED)" }}>
            <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-sm font-bold text-gray-900">Exportar como imagen</p>
              {loadingImg && <span className="text-xs text-brand-500 animate-pulse">Generando…</span>}
            </div>
            <p className="text-xs text-gray-400 mt-0.5">PNG optimizado para compartir por WhatsApp</p>
          </div>
          <svg className="h-4 w-4 text-gray-300 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
          </svg>
        </button>
      </div>

      {/* Hidden render target for the PNG export — fixed off-screen so html2canvas can read it */}
      <div style={{ position: "fixed", top: -9999, left: -9999, zIndex: -1, pointerEvents: "none" }}>
        <div ref={imgRef}>
          <ImageContent routine={routine} trainerName={trainerName} />
        </div>
      </div>
    </Modal>
  );
}
