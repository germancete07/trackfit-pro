// Pruebas de lib/coach.ts sin levantar la app.
import { execSync } from "node:child_process";
import fs from "node:fs";
process.env.NEXT_PUBLIC_COACH_WHATSAPP = "+54 9 11 2345-6789";
process.env.NEXT_PUBLIC_COACH_INSTAGRAM = "@profekannemann";
const out = ".coach-tmp";
// tsc suelto no resuelve el alias "@/": emite igual y el import se reescribe.
try {
  execSync(`npx tsc lib/coach.ts lib/types.ts --outDir ${out} --module es2022 --target es2022 --moduleResolution bundler --skipLibCheck`, { stdio: "pipe" });
} catch { /* el único error esperado es el del alias */ }
const emitted = `${out}/coach.js`;
if (!fs.existsSync(emitted)) { console.error("tsc no emitió", emitted); process.exit(1); }
fs.writeFileSync(emitted, fs.readFileSync(emitted, "utf8").replace('"@/lib/types"', '"./types.js"'));
const c = await import(`../${out}/coach.js`);
let ok = 0, bad = 0;
const check = (n, p, extra = "") => { p ? ok++ : bad++; if (!p) console.log("  FALLA:", n, extra); };

check("limpia el teléfono", c.COACH_WHATSAPP === "5491123456789", c.COACH_WHATSAPP);
check("saca la arroba", c.COACH_INSTAGRAM === "profekannemann", c.COACH_INSTAGRAM);
check("hay contacto", c.hasCoachContact === true);
const wa = c.whatsappUrl(c.advisoryMessage("Juan Ignacio Rodríguez", "hipertrofia"));
check("url de wa.me", wa.startsWith("https://wa.me/5491123456789?text="), wa);
const msg = decodeURIComponent(wa.split("text=")[1]);
check("usa el nombre de pila", msg.includes("Soy Juan.") && !msg.includes("Rodríguez"), msg);
check("usa el objetivo en texto", msg.includes("hipertrofia"), msg);
check("sin nombre ni objetivo no rompe", c.advisoryMessage(null, null) === "Hola! Te escribo desde TrackFit Pro. Me gustaría consultarte por un asesoramiento personalizado.");
check("instagram", c.instagramUrl() === "https://instagram.com/profekannemann");

const rep = c.reportMessage("/dashboard/progress", "  se colgó al guardar  ", "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1");
check("reporte con pantalla", rep.includes("Pantalla: /dashboard/progress"), rep);
check("reporte recorta espacios", rep.includes("Qué pasó: se colgó al guardar"), rep);
check("reporte resume el navegador", rep.includes("Dispositivo: iOS, Safari"), rep);
check("reporte sin detalle", c.reportMessage("/x", "   ", "").includes("(sin detalle)"));
check("ua desconocido", c.shortUserAgent("") === "desconocido");
check("ua android chrome", c.shortUserAgent("Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36") === "Android, Chrome");
check("el texto se escapa en la url", c.whatsappUrl("a&b=c").includes("a%26b%3Dc"));

fs.rmSync(out, { recursive: true, force: true });
console.log(`\n${ok} pruebas OK, ${bad} fallidas`);
process.exit(bad ? 1 : 0);
