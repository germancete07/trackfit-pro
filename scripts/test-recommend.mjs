// Pruebas del recomendador por reglas. No toca la base ni la IA.
import { execSync } from "node:child_process";
import fs from "node:fs";

const out = ".recommend-tmp";
try {
  execSync(`npx tsc lib/recommend.ts lib/types.ts --outDir ${out} --module es2022 --target es2022 --moduleResolution bundler --skipLibCheck`, { stdio: "pipe" });
} catch { /* el único error esperado es el del alias "@/" */ }
const emitted = `${out}/recommend.js`;
if (!fs.existsSync(emitted)) { console.error("tsc no emitió", emitted); process.exit(1); }
fs.writeFileSync(emitted, fs.readFileSync(emitted, "utf8").replace('"@/lib/types"', '"./types.js"'));
const r = await import(`../${emitted}`);

let ok = 0, bad = 0;
const check = (n, p, extra = "") => { p ? ok++ : bad++; if (!p) console.log("  FALLA:", n, extra); };

const rut = (slug, goal, level, days, min, equipment) =>
  ({ id: slug, slug, name: slug, description: null, goal, level, days_per_week: days, duration_minutes: min, equipment });

const CAT = [
  rut("salud-2d", "salud", "beginner", 2, 50, ["maquina", "polea", "peso_corporal"]),
  rut("hiper-3d", "hipertrofia", "intermediate", 3, 70, ["barra", "mancuernas", "maquina", "polea"]),
  rut("hiper-5d", "hipertrofia", "advanced", 5, 75, ["barra", "mancuernas", "maquina", "polea", "barra_fija"]),
  rut("casa-3d", "hipertrofia", "beginner", 3, 45, ["mancuernas", "banco", "peso_corporal"]),
  rut("fuerza-3d", "fuerza", "beginner", 3, 65, ["barra", "mancuernas", "maquina"]),
  rut("descenso-3d", "descenso_peso", "beginner", 3, 50, ["maquina", "cardio", "peso_corporal"]),
];
const perfil = (o) => ({ goal: null, level: null, daysPerWeek: null, sessionMinutes: null, equipment: [], ...o });

// El objetivo manda por encima de todo lo demás.
let top = r.recomendar(CAT, perfil({ goal: "descenso_peso", level: "beginner", daysPerWeek: 3, equipment: ["maquina", "cardio", "peso_corporal"] }))[0];
check("elige por objetivo", top.rutina.slug === "descenso-3d", top.rutina.slug);

// Aunque los días no coincidan, no se va a otro objetivo.
top = r.recomendar(CAT, perfil({ goal: "descenso_peso", daysPerWeek: 5, equipment: ["maquina", "cardio"] }))[0];
check("el objetivo gana a los días", top.rutina.slug === "descenso-3d", top.rutina.slug);

// Sin gimnasio: la de casa le gana a las que piden barra y máquinas.
top = r.recomendar(CAT, perfil({ goal: "hipertrofia", level: "beginner", daysPerWeek: 3, equipment: ["mancuernas", "banco", "peso_corporal"] }))[0];
check("respeta el equipamiento", top.rutina.slug === "casa-3d", top.rutina.slug);

// El nivel acerca: mismo objetivo y días, decide la experiencia.
top = r.recomendar(CAT, perfil({ goal: "hipertrofia", level: "advanced", daysPerWeek: 5, equipment: ["barra", "mancuernas", "maquina", "polea", "barra_fija"] }))[0];
check("respeta el nivel", top.rutina.slug === "hiper-5d", top.rutina.slug);

// Determinismo: dos llamadas iguales dan lo mismo, y el desempate es estable.
const p = perfil({ goal: "hipertrofia", level: "intermediate", daysPerWeek: 3 });
check("es determinístico",
  JSON.stringify(r.recomendar(CAT, p).map(x => x.rutina.slug)) === JSON.stringify(r.recomendar(CAT, p).map(x => x.rutina.slug)));

// Equipamiento faltante: se avisa, no se descarta.
const casa = r.puntuar(CAT[1], perfil({ goal: "hipertrofia", equipment: ["mancuernas"] }));
check("detecta lo que falta", JSON.stringify(casa.faltaEquipo) === '["barra","maquina","polea"]', JSON.stringify(casa.faltaEquipo));
check("el aviso aparece en el texto", r.explicacionPorReglas(casa).includes("no marcaste como disponible"), r.explicacionPorReglas(casa));
check("peso corporal nunca falta", r.equipoFaltante(["peso_corporal", "banco"], []).join() === "banco");

// Perfil vacío: no rompe y devuelve algo.
check("perfil vacío no rompe", r.recomendar(CAT, perfil({})).length === 2);
check("pide una sola", r.recomendar(CAT, perfil({ goal: "fuerza" }), 1).length === 1);
check("catálogo vacío", r.recomendar([], perfil({ goal: "fuerza" })).length === 0);

// Dos niveles de diferencia se penaliza.
const lejos = r.puntuar(CAT[2], perfil({ goal: "hipertrofia", level: "beginner" }));
const cerca = r.puntuar(CAT[1], perfil({ goal: "hipertrofia", level: "beginner" }));
check("castiga el nivel lejano", lejos.puntaje < cerca.puntaje, `${lejos.puntaje} vs ${cerca.puntaje}`);

// Que sobre tiempo no penaliza; que falte, sí.
const corta = r.puntuar(CAT[3], perfil({ goal: "hipertrofia", sessionMinutes: 90 }));
const larga = r.puntuar(CAT[2], perfil({ goal: "hipertrofia", sessionMinutes: 30 }));
check("penaliza la sesión que no entra", larga.puntaje < corta.puntaje, `${larga.puntaje} vs ${corta.puntaje}`);

// Las razones son legibles y no quedan vacías con un perfil completo.
const rec = r.recomendar(CAT, perfil({ goal: "fuerza", level: "beginner", daysPerWeek: 3, sessionMinutes: 70, equipment: ["barra", "mancuernas", "maquina"] }))[0];
check("explica el porqué", r.explicacionPorReglas(rec).length > 30, r.explicacionPorReglas(rec));

fs.rmSync(out, { recursive: true, force: true });
console.log(`\n${ok} pruebas OK, ${bad} fallidas`);
process.exit(bad ? 1 : 0);
