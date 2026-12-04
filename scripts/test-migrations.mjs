// Prueba las migraciones y las policies RLS en un Postgres embebido (PGlite).
// No se conecta a Supabase ni toca datos reales. Uso: npm run test:db
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";

const db = new PGlite();
await db.exec(`
create role anon; create role authenticated; create role service_role bypassrls;
create schema auth; create schema storage;
create table auth.users(id uuid primary key default gen_random_uuid(), email text,
  raw_user_meta_data jsonb default '{}', raw_app_meta_data jsonb default '{}', invited_at timestamptz, created_at timestamptz default now());
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create table storage.buckets(id text primary key, name text, public boolean default false, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as
  $$ select (string_to_array(name,'/'))[1:array_length(string_to_array(name,'/'),1)-1] $$;
create publication supabase_realtime;
grant usage on schema public, auth, storage to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
grant all on all tables in schema storage to anon, authenticated, service_role;
`);
const load = (f) => db.exec(fs.readFileSync(f, "utf8").replace(/create extension[^;]*;/gi, ""));
const KNOWN = { 22: /min\(uuid\)/, 32: /already exists/ }; // no reproducibles en base vacía / re-corrida
await load("supabase/schema.sql");
for (let i = 2; i <= 38; i++) {
  try { await load(i === 9 ? "migration_v9.sql" : `supabase/migration_v${i}.sql`); }
  catch (e) { await db.exec("rollback").catch(() => {}); if (!KNOWN[i]?.test(e.message)) throw new Error(`v${i}: ${e.message}`); }
}

let ok = 0, bad = 0;
const check = (name, pass, extra = "") => { pass ? ok++ : bad++; if (!pass) console.log("  FALLA:", name, extra); };
async function as(role, uid, sql, params = []) {
  await db.exec(`set role ${role}; select set_config('request.jwt.claim.sub','${uid ?? ""}',false);`);
  try { return await db.query(sql, params); } finally { await db.exec("reset role; select set_config('request.jwt.claim.sub','',false);"); }
}
const U = (uid, sql, p) => as("authenticated", uid, sql, p);
const SVC = (sql, p) => as("service_role", null, sql, p);
const allow = async (n, fn, rows = 1) => { try { const r = await fn(); const c = r.rows.length; check(n, c === rows, `filas=${c}`); return r; } catch (e) { check(n, false, e.message); } };
const deny = async (n, fn) => { try { const r = await fn(); check(n, r.rows.length === 0, `filas=${r.rows.length}`); } catch (e) { check(n, /42501|row-level|permission|No se p|check constraint/.test((e.code ?? "") + e.message), e.message); } };
const newUser = async (meta = {}) => (await db.query("insert into auth.users(email,raw_user_meta_data) values($1,$2) returning id", [`${Math.random()}@t.t`, meta])).rows[0].id;
const one = async (sql, p) => (await db.query(sql, p)).rows[0];

await db.exec("insert into storage.buckets(id,name,public) values('progress-photos','progress-photos',true) on conflict do nothing");
// Datos previos, creados con el esquema viejo
const preT = await newUser({ role: "trainer" }), preS = await newUser({ role: "student", trainer_id: preT });
await db.query("insert into sessions(trainer_id,student_id,name,status) values($1,$2,'vieja','completed')", [preT, preS]);
await db.query("insert into notifications(user_id,type,message) values($1,'correction_submitted','subi' || E'\\u00C3\\u00B3' || ' un video')", [preT]);

// Cada migración, dos veces: idempotencia
for (const v of [39, 40, 41, 42, 43]) for (let k = 0; k < 2; k++) await load(`supabase/migration_v${v}.sql`);

const mkTrainer = async () => { const id = await newUser({ role: "trainer" }); await SVC("update profiles set role='trainer' where id=$1", [id]); return id; };
const mkStudent = async (t) => { const id = await newUser(); await SVC("update profiles set trainer_id=$2 where id=$1", [id, t]); return id; };

// ── Datos previos intactos
check("sesión vieja intacta", (await one("select count(*)::int c from sessions where name='vieja' and trainer_id=$1", [preT])).c === 1);
check("mojibake corregido", (await one("select message from notifications where user_id=$1", [preT])).message === "subió un video");

// ── S3: alta
const evil = await newUser({ role: "trainer", trainer_id: preT, full_name: "x" });
const ep = await one("select role, trainer_id from profiles where id=$1", [evil]);
check("signup no elige rol ni entrenador", ep.role === "student" && ep.trainer_id === null);
const A = await mkTrainer(), B = await mkTrainer();
check("registro de entrenador (servidor)", (await one("select role from profiles where id=$1", [A])).role === "trainer");
const inv = await newUser({ role: "student", trainer_id: A });
await db.query("update auth.users set invited_at=now() where id=$1", [inv]);
check("invitación de main vincula (puente)", (await one("select trainer_id from profiles where id=$1", [inv])).trainer_id === A);
const bogus = await newUser({ trainer_id: "no-es-uuid" });
await db.query("update auth.users set invited_at=now() where id=$1", [bogus]);
check("metadata inválida no rompe el alta", true);

const a1 = await mkStudent(A), a2 = await mkStudent(A), b1 = await mkStudent(B), solo = await newUser(), solo2 = await newUser();

// ── S1: perfiles
for (const [c, v] of [["role", "trainer"], ["is_admin", true], ["plan", "elite"], ["plan_expires_at", "2099-01-01"], ["trial_ends_at", "2099-01-01"], ["trainer_id", B], ["email", "otro@x.x"], ["mp_preapproval_id", "x"], ["trainer_notes", "x"], ["archived", true]])
  await deny(`alumno no cambia ${c}`, () => U(a1, `update profiles set ${c}=$1 where id=$2 returning id`, [v, a1]));
await deny("entrenador no se da plan", () => U(A, "update profiles set plan='elite' where id=$1 returning id", [A]));
await deny("entrenador no cambia rol de su alumno", () => U(A, "update profiles set role='trainer' where id=$1 returning id", [a1]));
await deny("entrenador no transfiere alumno", () => U(A, "update profiles set trainer_id=$2 where id=$1 returning id", [a1, B]));
await deny("entrenador ajeno no edita alumno", () => U(B, "update profiles set trainer_notes='x' where id=$1 returning id", [a1]));
await deny("no se inserta perfil desde el navegador", () => U(a1, "insert into profiles(id,email,role) values($1,'z','trainer') returning id", [a1]));
await allow("alumno edita sus datos", () => U(a1, "update profiles set full_name='N', sex='male', weight_kg=70, preferred_training_days='{1,3}', theme_preference='light', onboarding_completed=true, reminder_hour=9, avatar_url='u', fitness_goal='fuerza', training_days_per_week=3, available_equipment='{barra}' where id=$1 returning id", [a1]));
await allow("entrenador edita su espacio", () => U(A, "update profiles set space_name='E', onboarding_completed=true where id=$1 returning id", [A]));
await allow("entrenador edita notas y fecha", () => U(A, "update profiles set trainer_notes='n', start_date='2026-01-01' where id=$1 returning id", [a1]));
await allow("servidor cambia plan", () => SVC("update profiles set plan='pro' where id=$1 returning id", [A]));
await allow("alumno lee el perfil de su entrenador", () => U(a1, "select id from profiles where id=$1", [A]));
await deny("independiente no lee perfiles ajenos", () => U(solo, "select id from profiles where id=$1", [a1]));

// ── Rutina y sesión con entrenador (flujos de main)
const tpl = (await allow("entrenador crea rutina", () => U(A, "insert into session_templates(trainer_id,name) values($1,'R') returning id", [A]))).rows[0].id;
const asg = (await allow("entrenador asigna", () => U(A, "insert into routine_assignments(trainer_id,student_id,template_id,start_date) values($1,$2,$3,'2026-01-01') returning id", [A, a1, tpl]))).rows[0].id;
const ses = (await allow("entrenador crea sesión", () => U(A, "insert into sessions(trainer_id,student_id,name,scheduled_date,assignment_id) values($1,$2,'S','2026-01-05',$3) returning id", [A, a1, asg]))).rows[0].id;
const ex = (await allow("entrenador crea ejercicio", () => U(A, "insert into exercises(session_id,name) values($1,'Sentadilla') returning id", [ses]))).rows[0].id;
await deny("entrenador no crea sesión a alumno ajeno", () => U(B, "insert into sessions(trainer_id,student_id,name) values($1,$2,'X') returning id", [B, a1]));
await deny("entrenador no asigna a alumno ajeno", () => U(B, "insert into routine_assignments(trainer_id,student_id,template_id,start_date) values($1,$2,$3,'2026-01-01') returning id", [B, a1, tpl]));
await allow("entrenador marca descarga", () => U(A, "update sessions set is_deload=true where id=$1 returning id", [ses]));
await allow("alumno reprograma", () => U(a1, "update sessions set scheduled_date='2026-01-06', original_date='2026-01-05' where id=$1 returning id", [ses]));
for (const [c, v] of [["trainer_id", null], ["student_id", a2], ["logged_by_trainer", true], ["is_deload", false], ["assignment_id", null], ["name", "hack"]])
  await deny(`alumno no cambia sessions.${c}`, () => U(a1, `update sessions set ${c}=$1 where id=$2 returning id`, [v, ses]));
await deny("alumno con entrenador no crea sesiones", () => U(a1, "insert into sessions(student_id,name) values($1,'X') returning id", [a1]));
const log = (u, s, e) => () => U(u, "insert into exercise_logs(student_id,session_id,exercise_id,weight_kg,completed_sets,actual_reps,actual_weights) values($1,$2,$3,80,3,'{8,8,6}','{80,80,NULL}') returning id", [u, s, e]);
await allow("alumno registra lo suyo", log(a1, ses, ex));
await deny("v36: otro alumno no registra en sesión ajena", log(a2, ses, ex));
await deny("alumno de otro entrenador no registra", log(b1, ses, ex));
await allow("entrenador lee el registro", () => U(A, "select id from exercise_logs where session_id=$1", [ses]));
await deny("otro entrenador no lo lee", () => U(B, "select id from exercise_logs where session_id=$1", [ses]));
await deny("peso negativo rechazado", () => U(a1, "update exercise_logs set actual_weights='{-5}' where session_id=$1 returning id", [ses]));
await allow("alumno termina", () => U(a1, "update sessions set status='completed', completed_at=now() where id=$1 returning id", [ses]));
check("notificación única al entrenador", (await one("select count(*)::int c from notifications where user_id=$1 and type='session_logged'", [A])).c === 1);
await allow("entrenador carga medidas", () => U(A, "insert into body_measurements(student_id,trainer_id,weight_kg) values($1,$2,70) returning id", [a1, A]));
await allow("entrenador carga días", () => U(A, "insert into training_days(student_id,trainer_id,day_of_week) values($1,$2,1) returning id", [a1, A]));
await allow("video: alta", () => U(a1, "insert into video_corrections(student_id,trainer_id,exercise_name,video_url) values($1,$2,'S','u') returning id", [a1, A]));
check("texto de video sin mojibake", /subió un video.*corrección/.test((await one("select message from notifications where user_id=$1 and type='correction_submitted'", [A])).message));
await allow("chat", () => U(a1, "insert into messages(trainer_id,student_id,sender_id,content) values($1,$2,$2,'hola') returning id", [A, a1]));

// ── Modo independiente
const off = (await SVC("insert into session_templates(name,is_official,is_published,slug,goal,level,days_per_week) values('Oficial',true,true,'of','fuerza','beginner',3) returning id")).rows[0].id;
const offDraft = (await SVC("insert into session_templates(name,is_official,is_published,slug,goal,level,days_per_week) values('Borrador',true,false,'bo','fuerza','beginner',3) returning id")).rows[0].id;
const day = (await SVC("insert into routine_days(template_id,day_number,name) values($1,1,'A') returning id", [off])).rows[0].id;
await SVC("insert into template_exercises(template_id,routine_day_id,name) values($1,$2,'Press')", [off, day]);
await allow("independiente lee oficial", () => U(solo, "select id from session_templates"));
await allow("independiente lee días", () => U(solo, "select id from routine_days"));
await allow("independiente lee ejercicios", () => U(solo, "select id from template_exercises"));
await deny("anon no lee la biblioteca", () => as("anon", null, "select id from session_templates"));
await deny("nadie edita una oficial", () => U(A, "update session_templates set name='x' where id=$1 returning id", [off]));
await deny("entrenador no crea oficial", () => U(A, "insert into session_templates(name,is_official,is_published,slug,goal,level,days_per_week) values('x',true,true,'x','fuerza','beginner',3) returning id"));
await deny("entrenador no oficializa la suya", () => U(A, "update session_templates set is_official=true, slug='q', goal='fuerza', level='beginner', days_per_week=3 where id=$1 returning id", [tpl]));
await deny("no se autoasigna rutina privada", () => U(solo, "insert into routine_assignments(student_id,template_id,start_date) values($1,$2,'2026-01-01') returning id", [solo, tpl]));
await deny("no se autoasigna borrador", () => U(solo, "insert into routine_assignments(student_id,template_id,start_date) values($1,$2,'2026-01-01') returning id", [solo, offDraft]));
await deny("alumno con entrenador no se autoasigna", () => U(a2, "insert into routine_assignments(student_id,template_id,start_date) values($1,$2,'2026-01-01') returning id", [a2, off]));
await deny("no asigna a otro", () => U(solo, "insert into routine_assignments(student_id,template_id,start_date) values($1,$2,'2026-01-01') returning id", [solo2, off]));
const sa = (await allow("autoasignación", () => U(solo, "insert into routine_assignments(student_id,template_id,start_date) values($1,$2,'2026-01-01') returning id", [solo, off]))).rows[0].id;
const ss = (await allow("crea su sesión", () => U(solo, "insert into sessions(student_id,name,scheduled_date,assignment_id) values($1,'S','2026-01-05',$2) returning id", [solo, sa]))).rows[0].id;
const se = (await allow("crea su ejercicio", () => U(solo, "insert into exercises(session_id,name) values($1,'Press') returning id", [ss]))).rows[0].id;
await deny("no cuelga sesión de asignación ajena", () => U(solo2, "insert into sessions(student_id,name,assignment_id) values($1,'S',$2) returning id", [solo2, sa]));
await deny("no agrega ejercicios a sesión ajena", () => U(solo2, "insert into exercises(session_id,name) values($1,'x') returning id", [ss]));
await deny("no agrega ejercicios a sesión del entrenador", () => U(a1, "insert into exercises(session_id,name) values($1,'x') returning id", [ses]));
await allow("registra", log(solo, ss, se));
await allow("termina (sin entrenador no notifica)", () => U(solo, "update sessions set status='completed', completed_at=now() where id=$1 returning id", [ss]));
await allow("completa su ciclo", () => U(solo, "update routine_assignments set status='completed' where id=$1 returning id", [sa]));
await deny("no se vincula solo a un entrenador", () => U(solo, "update profiles set trainer_id=$1 where id=$2 returning id", [A, solo]));
await allow("medida propia", () => U(solo, "insert into body_measurements(student_id,weight_kg) values($1,70) returning id", [solo]));
await allow("día propio", () => U(solo, "insert into training_days(student_id,day_of_week) values($1,2) returning id", [solo]));
await allow("foto propia", () => U(solo, "insert into progress_photos(student_id,photo_url) values($1,'p') returning id", [solo]));
await allow("objetivo propio", () => U(solo, "insert into user_goals(student_id,kind,title) values($1,'custom','t') returning id", [solo]));
await deny("objetivo a nombre de otro", () => U(solo2, "insert into user_goals(student_id,kind,title) values($1,'custom','t') returning id", [solo]));
for (const t of ["sessions", "exercises", "routine_assignments", "body_measurements", "progress_photos", "user_goals", "exercise_logs"]) {
  const k = t === "exercises" ? "session_id" : "student_id";
  await deny(`otro independiente no lee ${t}`, () => U(solo2, `select id from ${t} where ${k}=$1`, [t === "exercises" ? ss : solo]));
  await deny(`entrenador no vinculado no lee ${t}`, () => U(A, `select id from ${t} where ${k}=$1`, [t === "exercises" ? ss : solo]));
}
// Vinculación posterior
await SVC("update profiles set trainer_id=$1 where id=$2", [A, solo]);
for (const t of ["sessions", "exercises", "routine_assignments", "body_measurements", "progress_photos", "user_goals", "exercise_logs"]) {
  const k = t === "exercises" ? "session_id" : "student_id";
  await allow(`vinculado: entrenador lee ${t}`, () => U(A, `select id from ${t} where ${k}=$1`, [t === "exercises" ? ss : solo]));
  await deny(`vinculado: otro entrenador no lee ${t}`, () => U(B, `select id from ${t} where ${k}=$1`, [t === "exercises" ? ss : solo]));
}
await deny("entrenador no edita historial autogestionado", () => U(A, "update sessions set name='x' where id=$1 returning id", [ss]));

// ── IA
const q = async (u, g = 100) => (await SVC("select consume_ai_quota($1,'onb',3,$2) r", [u, g])).rows[0].r;
check("cupo por usuario", JSON.stringify([await q(a1), await q(a1), await q(a1), await q(a1)]) === '["ok","ok","ok","user"]');
check("cupo global", (await q(a2, 3)) === "global");
check("cupo global devuelve el del usuario", (await one("select count from ai_usage where user_id=$1", [a2])).count === 0);
await deny("cupo no invocable por usuarios", () => U(a1, "select consume_ai_quota($1,'onb',99,99)", [a1]));
await deny("uso de IA no legible", () => U(a1, "select * from ai_usage"));
await deny("recomendación no escribible", () => U(a1, "insert into ai_recommendations(user_id,feature,source,result) values($1,'x','ai','{}') returning id", [a1]));
await deny("trigger no invocable por RPC", () => U(a1, "select notify_on_message()"));

// ── Equipamiento
const EQ = ["Banda","Bicicleta","Polea","Barra","Mancuerna o disco","Pelota medicinal","Banco inclinado","Máquina o barra","Peso corporal","Máquina asistida","Barra + cajón","Barra EZ","Cinta","Máquina de remos","Mancuernas","Mancuerna","Máquina Smith","Máquina / Peso corporal","Barra fija","Mancuernas + banco","Banda elástica","Rueda abdominal","Paralelas","Kettlebell","Máquina","Banco","Cajón","Mancuerna + banco","Barra + banco","Cajón pliométrico","Soga","Barra en landmine"];
for (const e of EQ) check(`equipo "${e}"`, (await one("select cardinality(normalize_equipment($1)) n", [e])).n > 0);
check("barra + cajón", JSON.stringify((await one("select normalize_equipment('Barra + cajón') n")).n) === '["barra","cajon"]');

// ── v44 (post-deploy)
await db.query("insert into storage.objects(bucket_id,name) values('progress-photos',$1)", [`${a1}/f.jpg`]);
for (let k = 0; k < 2; k++) await load("supabase/migration_v44.sql");
const obj = "select id from storage.objects where bucket_id='progress-photos'";
await allow("foto: dueño", () => U(a1, obj)); await allow("foto: su entrenador", () => U(A, obj));
await deny("foto: otro alumno", () => U(a2, obj)); await deny("foto: otro entrenador", () => U(B, obj)); await deny("foto: anónimo", () => as("anon", null, obj));

// ── v45: origen del alta
for (let k = 0; k < 2; k++) await load("supabase/migration_v45.sql");
const src = async (id) => (await one("select signup_source s from profiles where id=$1", [id])).s;
check("backfill: entrenador = self", (await src(A)) === "self");
check("backfill: alumno invitado = trainer_invite", (await src(a1)) === "trainer_invite");
// solo2 nunca se vincula: representa al alumno que llegó por su cuenta.
check("backfill: alumno sin entrenador queda sin origen", (await src(solo2)) === null);
await deny("alumno no cambia su origen", () => U(a1, "update profiles set signup_source='self' where id=$1 returning id", [a1]));
await deny("entrenador no cambia el origen de su alumno", () => U(A, "update profiles set signup_source='self' where id=$1 returning id", [a1]));
await deny("origen inválido rechazado", () => SVC("update profiles set signup_source='inventado' where id=$1 returning id", [solo2]));
await allow("el servidor sí marca el origen", () => SVC("update profiles set signup_source='self' where id=$1 returning id", [solo2]));

// ── v46: límite de intentos del alta
for (let k = 0; k < 2; k++) await load("supabase/migration_v46.sql");
const rl = async (key, limit = 3) => (await one("select consume_rate_limit('signup',$1,$2) c", [key, limit])).c;
check("deja pasar hasta el tope", JSON.stringify([await rl("ip-a"), await rl("ip-a"), await rl("ip-a")]) === "[true,true,true]");
check("corta pasado el tope", (await rl("ip-a")) === false);
check("otra IP no se ve afectada", (await rl("ip-b")) === true);
check("el rechazo no sigue sumando", (await one("select count from rate_limits where bucket='signup' and key='ip-a'")).count === 3);
check("sin key no pasa", (await rl("")) === false);
await deny("cupo de alta no invocable por usuarios", () => U(a1, "select consume_rate_limit('signup','x',9)"));
await deny("tabla de cupos no legible", () => U(a1, "select * from rate_limits"));

// ── v47 + seed de rutinas oficiales
for (let k = 0; k < 2; k++) await load("supabase/migration_v47.sql");
check("v47: todo ejercicio global con equipamiento", (await one("select count(*)::int c from exercise_library where is_global and cardinality(equipment_tags)=0")).c === 0);
check("v47: no duplica ejercicios", (await one("select count(*)::int c from exercise_library where is_global and name='Elíptico'")).c === 1);
await deny("objetivo inventado rechazado", () => SVC("update session_templates set goal='x' where is_official returning id"));
try {
  await load("supabase/seed_official_routines.sql");
  const tid = (await one("select id from session_templates where slug='full-body-inicio-2d'")).id;
  // Igual que buildSessionRows: la sesión guarda el día desnormalizado.
  await db.query("insert into sessions(student_id,name,routine_day_id,routine_day_number,routine_day_name) select $1,'con seed',id,day_number,name from routine_days where template_id=$2 and day_number=1", [solo2, tid]);
  await db.query("update session_templates set is_published=true where id=$1", [tid]);
  await load("supabase/seed_official_routines.sql");
  check("seed: re-correr conserva publicada y el id", (await one("select is_published p from session_templates where id=$1", [tid])).p === true);
  check("seed: re-correr conserva la sesión", (await one("select count(*)::int c from sessions where name='con seed'")).c === 1);
  // sessions.routine_day_id es ON DELETE SET NULL (v17): al rehacer los días la
  // sesión sobrevive y conserva el nombre denormalizado, que es lo que muestra
  // la app. Si alguien cambiara ese FK a CASCADE, esta prueba lo caza.
  check("seed: la sesión conserva el nombre del día", (await one("select routine_day_name n from sessions where name='con seed'")).n === "Día 1");
} catch (e) { await db.exec("rollback").catch(() => {}); check("seed corre dos veces", false, e.message); }
const seedQ = async (w) => (await one(`select count(*)::int c from template_exercises te join session_templates t on t.id=te.template_id and t.is_official and t.slug like '%-%d' where ${w}`)).c;
check("seed: 18 rutinas", (await one("select count(*)::int c from session_templates where is_official and default_weeks is not null")).c === 18);
check("seed: dosis y series coinciden", await seedQ("cardinality(coalesce(te.target_reps,te.target_seconds)) <> te.sets") === 0);
check("seed: un solo par de columnas por modo", await seedQ("(te.measure_type='time') <> (te.target_reps is null) or (te.measure_type='reps') <> (te.target_seconds is null)") === 0);
check("seed: tiempo con ″ real", await seedQ("te.measure_type='time' and te.reps !~ '^[0-9]+″(-[0-9]+″)*$'") === 0);
if (process.argv.includes("--volumen")) {
  const r = await db.query(`select t.slug, case when l.m in ('Dorsal','Romboides','Trapecio') then 'Espalda' when l.m like 'Pecho%' then 'Pecho' else l.m end musculo, sum(l.w*te.sets)::float series
    from template_exercises te join session_templates t on t.id=te.template_id and t.is_official and t.goal in ('hipertrofia','recomposicion')
    join lateral (select muscle_primary m, 1.0 w from exercise_library where id=te.library_exercise_id union all select muscle_secondary, 0.5 from exercise_library where id=te.library_exercise_id) l on l.m is not null
    group by 1,2 order by 1,3 desc`);
  const by = {}; for (const x of r.rows) (by[x.slug] ??= []).push(`${x.musculo} ${x.series}`);
  for (const [k, v] of Object.entries(by)) console.log(k + ": " + v.join(", "));
}

// ── v48: nota del alumno al entrenador
for (let k = 0; k < 2; k++) await load("supabase/migration_v48.sql");
const nota = "cambié el press plano por mancuernas, me molestaba la muñeca";
await allow("alumno deja nota en su sesión", () => U(a1, "update sessions set student_note=$2 where id=$1 returning id", [ses, nota]));
await deny("otro alumno no escribe nota ajena", () => U(a2, "update sessions set student_note='mía' where id=$1 returning id", [ses]));
await deny("el guard sigue cerrado al resto", () => U(a1, "update sessions set name='otro' where id=$1 returning id", [ses]));
await deny("tope de 1000 caracteres", () => SVC("update sessions set student_note=repeat('x',1001) where id=$1 returning id", [ses]));
// Sesión nueva para la notificación: la vieja ya notificó y la dedupe por
// (user_id, reference_id) no deja repetir.
const sN = (await U(A, "insert into sessions(trainer_id,student_id,name) values($1,$2,'con nota') returning id", [A, a1])).rows[0].id;
await U(a1, "update sessions set student_note=$2 where id=$1", [sN, nota]);
await U(a1, "update sessions set status='completed' where id=$1", [sN]);
check("la notificación avisa que hay nota", /te dejó una nota/.test((await one("select message from notifications where reference_id=$1", [sN])).message));
const sS = (await U(A, "insert into sessions(trainer_id,student_id,name) values($1,$2,'sin aviso') returning id", [A, a1])).rows[0].id;
await U(a1, "update sessions set status='completed' where id=$1", [sS]);
check("sin nota la notificación no la menciona", !/te dejó una nota/.test((await one("select message from notifications where reference_id=$1", [sS])).message));

// ── Borrar un entrenador conserva el historial
await db.query("delete from auth.users where id=$1", [A]);
check("historial sobrevive al borrado del entrenador", (await one("select count(*)::int c from exercise_logs where student_id=$1", [a1])).c === 1
  && (await one("select trainer_id t from sessions where id=$1", [ses])).t === null);

console.log(`\n${ok} pruebas OK, ${bad} fallidas`);
process.exit(bad ? 1 : 0);
