// Fuente de las rutinas oficiales. Criterios y evidencia: specs/rutinas-oficiales-criterios.md
// Se valida y se convierte en SQL con: node scripts/build-official-routines.mjs
//
// s(descanso, ejercicio, dosis, nota?)  → ejercicio solo
// b(descanso, [ejercicio, dosis, nota?], ...) → bloque de 2 o 3 (superserie / circuito)
// dosis: "12-10-8" o "12x3" en repeticiones, "40sx3" en segundos.
const s = (rest, ...ex) => ({ rest, ex: [ex] });
const b = (rest, ...ex) => ({ rest, ex });
const d = (name, ...blocks) => ({ name, blocks });

const UNI = "Las repeticiones son por lado.";
const UNIT = "El tiempo es por lado.";
const DROP = "Dropset en la última serie: al fallo, bajar 25% el peso y seguir hasta el fallo.";
const FZA = "Dejá 2 o 3 repeticiones en reserva. Cuando completes todas las series, subí el peso.";
const HIP = "Llegá a 1 o 2 repeticiones del fallo. Al completar el tope en todas las series, subí el peso.";
const RIT = "Ritmo sostenido: tenés que poder hablar entrecortado.";
const EXP = "Máxima velocidad en cada repetición. Cortá la serie si perdés altura o velocidad.";

const PB = "Press banca con barra", PBM = "Press banca con mancuernas", PIM = "Press banca inclinado con mancuernas",
  PIB = "Press banca inclinado con barra", PMAQ = "Press en máquina pecho", PMB = "Press militar con barra",
  PMM = "Press militar con mancuernas", PMH = "Press en máquina hombros", FLEX = "Flexiones de brazos",
  SQ = "Sentadilla con barra trasera", GOB = "Sentadilla goblet con mancuerna", BUL = "Sentadilla búlgara",
  PRE = "Prensa de piernas", ZAN = "Zancada inversa", STEP = "Step-up con mancuernas", EXT = "Extensión de cuádriceps en máquina",
  PM = "Peso muerto convencional", RDL = "Peso muerto rumano", RDLM = "Peso muerto rumano con mancuernas", HT = "Hip thrust con barra",
  FEM = "Curl femoral acostado en máquina", FEMS = "Curl femoral sentado en máquina", PUE = "Puente de glúteos en suelo",
  JAL = "Jalón al pecho en polea", JALN = "Jalón agarre neutro en polea", DOM = "Dominadas pronadas",
  REP = "Remo en polea sentado", REMQ = "Remo en máquina pecho apoyado", REM = "Remo con mancuerna unilateral", REB = "Remo con barra pronado",
  FP = "Face pull en polea", LAT = "Elevaciones laterales con mancuernas", PAJ = "Elevaciones posteriores (pájaros)",
  CBB = "Curl de bíceps con barra", CBM = "Curl de bíceps con mancuernas alternado", CBP = "Curl de bíceps en polea", MAR = "Curl martillo",
  TRI = "Extensión de tríceps en polea", TRC = "Extensión de tríceps sobre cabeza", TAL = "Elevación de talones de pie", TALS = "Elevación de talones sentado",
  PL = "Plancha isométrica", PLL = "Plancha lateral", DB = "Dead bug", PP = "Pájaro perro", PAL = "Pallof press",
  BICI = "Bicicleta estática", CIN = "Caminata inclinada en cinta", REMO = "Remo en máquina (cardio)", ELI = "Elíptico",
  BOX = "Sombra de boxeo", MARCHA = "Marcha en el lugar con rodillas altas", SOGA = "Soga de batida", TRINEO = "Empuje de trineo",
  GRAN = "Caminata del granjero", SWING = "Kettlebell swing", SIT = "Sentadilla a banco", RBAN = "Remo con banda", PBAN = "Press de pecho con banda",
  LBAN = "Desplazamiento lateral con banda", ABD = "Abducción de cadera en máquina", PIC = "Pull-over en polea", CRU = "Cruce de poleas alto a bajo",
  CMJ = "Salto con contramovimiento", BJ = "Box jump", BROAD = "Broad jump", MBP = "Lanzamiento de balón medicinal a pared", SLAM = "Medicine ball slam",
  POGO = "Saltos de tobillo (pogos)";

export const ROUTINES = [
{ slug: "full-body-inicio-2d", name: "Full body inicio, 2 días", goal: "salud", level: "beginner", minutes: 50, weeks: 8,
  equipment: ["maquina","polea","mancuernas","peso_corporal"],
  description: "Dos días de cuerpo completo en bloques de dos. Para arrancar o volver después de un parate, con técnica antes que peso.",
  days: [
  d("Día 1", b(75,[PRE,"12x3"],[REMQ,"12x3"]), b(75,[PMAQ,"12x3"],[FEM,"12x3"]), b(60,[JAL,"12x3"],[PUE,"15x3"]), b(45,[DB,"10x2",UNI],[TAL,"15x2"])),
  d("Día 2", b(75,[GOB,"12x3"],[JAL,"12x3"]), b(75,[RDLM,"12x3"],[PMM,"12x3"]), b(60,[PBM,"12x3"],[REP,"12x3"]), b(45,[PL,"25sx3"],[ABD,"15x3"])) ] },

{ slug: "full-body-inicio-3d", name: "Full body inicio, 3 días", goal: "salud", level: "beginner", minutes: 55, weeks: 8,
  equipment: ["maquina","polea","mancuernas","peso_corporal"],
  description: "La base para empezar: tres días de cuerpo completo en bloques de dos, combinando tren inferior y superior.",
  days: [
  d("Día 1", b(75,[PRE,"12x3"],[PMAQ,"12x3"]), b(75,[FEM,"12x3"],[JAL,"12x3"]), b(60,[LAT,"15x2"],[PUE,"15x2"]), b(45,[PL,"25sx3"],[TAL,"15x3"])),
  d("Día 2", b(75,[GOB,"12x3"],[REP,"12x3"]), b(75,[RDLM,"12x3"],[PMM,"10x3"]), b(60,[CBM,"12x2"],[TRI,"12x2"]), b(45,[DB,"10x3",UNI],[ABD,"15x3"])),
  d("Día 3", b(75,[STEP,"10x3",UNI],[PBM,"12x3"]), b(75,[FEMS,"12x3"],[REMQ,"12x3"]), b(60,[FP,"15x2"],[EXT,"15x2"]), b(45,[PLL,"20sx2",UNIT],[PP,"10x2",UNI])) ] },

{ slug: "full-body-general-3d", name: "Full body general, 3 días", goal: "recomposicion", level: "intermediate", minutes: 60, weeks: 10,
  equipment: ["barra","mancuernas","maquina","polea","banco"],
  description: "El básico pesado combinado con tren superior, y después bloques con accesorios. Barra, mancuerna y máquina repartidas en la semana.",
  days: [
  d("Día 1 — Sentadilla", b(120,[SQ,"12-10-8-8"],[REP,"12-12-10-10"]), b(75,[PIM,"12x3"],[RDLM,"12x3"]), b(60,[LAT,"15x3"],[FEM,"12x3"]), b(45,[PL,"40sx3"],[TAL,"15x3"])),
  d("Día 2 — Peso muerto", b(120,[RDL,"12-10-8-8"],[PMB,"10-10-8-8"]), b(75,[BUL,"10x3",UNI],[JALN,"12x3"]), b(60,[FP,"15x3"],[CRU,"15x3"]), b(45,[PAL,"12x3",UNI],[TRI,"15x3"])),
  d("Día 3 — Hip thrust", b(120,[HT,"12-10-8-8"],[PB,"12-10-8-8"]), b(75,[ZAN,"12x3",UNI],[REM,"12x3",UNI]), b(60,[CBM,"12x3"],[FEMS,"15x3"]), b(45,[PLL,"30sx3",UNIT],[TALS,"15x3"])) ] },

{ slug: "full-body-general-4d", name: "Full body general, 4 días", goal: "recomposicion", level: "intermediate", minutes: 60, weeks: 10,
  equipment: ["barra","mancuernas","maquina","polea","banco","barra_fija"],
  description: "Cuatro días de cuerpo completo alternando un básico por sesión y bloques agonista-antagonista.",
  days: [
  d("Día 1 — Sentadilla", b(120,[SQ,"12-10-8-8"],[JAL,"12-12-10-10"]), b(75,[PBM,"12x3"],[FEM,"12x3"]), b(60,[LAT,"15x3"],[TAL,"15x3"]), b(45,[PL,"40sx3"],[CBB,"12x3"])),
  d("Día 2 — Peso muerto", b(120,[PM,"8-8-6-6"],[PMM,"10x4"]), b(75,[EXT,"15x3"],[REMQ,"12x3"]), b(60,[CRU,"15x3"],[ABD,"15x3"]), b(45,[PAL,"12x3",UNI],[TRI,"15x3"])),
  d("Día 3 — Press banca", b(120,[PB,"12-10-8-8"],[BUL,"10x4",UNI]), b(75,[REM,"12x3",UNI],[STEP,"12x3",UNI]), b(60,[FP,"15x3"],[FEMS,"15x3"]), b(45,[PLL,"30sx3",UNIT],[MAR,"12x3"])),
  d("Día 4 — Hip thrust", b(120,[HT,"12-10-8-8"],[DOM,"8-8-6-6"]), b(75,[PRE,"15x3"],[PIM,"12x3"]), b(60,[PAJ,"15x3"],[ZAN,"12x3",UNI]), b(45,[DB,"12x3",UNI],[TRC,"12x3"])) ] },

{ slug: "full-body-avanzado-4d", name: "Full body avanzado, énfasis rotativo", goal: "hipertrofia", level: "advanced", minutes: 70, weeks: 10,
  equipment: ["barra","mancuernas","maquina","polea","banco","barra_fija"],
  description: "Todo el cuerpo en cada sesión, con un grupo protagonista por día: cuádriceps, espalda, pecho y cadena posterior.",
  days: [
  d("Día 1 — Énfasis cuádriceps", s(180,SQ,"10-8-8-6",HIP), b(90,[PRE,"12x3"],[JALN,"12x3"]), b(75,[EXT,"20x3",DROP],[PBM,"12x3"]), b(60,[LAT,"20x3"],[FEM,"12x3"])),
  d("Día 2 — Énfasis espalda", s(150,DOM,"8x4",HIP), b(90,[REP,"12x3"],[PMM,"10x3"]), b(75,[PIC,"15x3"],[BUL,"10x3",UNI]), b(60,[FP,"20x3"],[TRI,"15x3"])),
  d("Día 3 — Énfasis pecho", s(150,PB,"10-8-8-6",HIP), b(90,[PIM,"10x3"],[REMQ,"12x3"]), b(75,[CRU,"20x3",DROP],[FEMS,"12x3"]), b(60,[MAR,"12x3"],[ZAN,"12x3",UNI])),
  d("Día 4 — Énfasis cadena posterior", s(180,RDL,"10-8-8-8",HIP), b(90,[HT,"12x3"],[JAL,"12x3"]), b(75,[FEM,"15x3",DROP],[PMH,"12x3"]), b(60,[CBP,"15x3"],[TAL,"15x3"])) ] },

{ slug: "full-body-mancuernas-casa-3d", name: "Full body en casa con mancuernas", goal: "hipertrofia", level: "beginner", minutes: 45, weeks: 8,
  equipment: ["mancuernas","banco","banda","peso_corporal"],
  description: "Tres días en casa con mancuernas, banco y una banda. Todo en bloques de dos.",
  days: [
  d("Día 1", b(75,[GOB,"15x3"],[PBM,"12x3"]), b(75,[RDLM,"12x3"],[REM,"12x3",UNI]), b(60,[LAT,"15x3"],[PUE,"15x3"]), b(45,[PL,"30sx3"],[CBM,"12x3"])),
  d("Día 2", b(75,[ZAN,"12x3",UNI],[PMM,"12x3"]), b(75,[PUE,"20x3"],[RBAN,"15x3"]), b(60,[PIM,"12x3"],[LBAN,"30sx3"]), b(45,[DB,"10x3",UNI],[TRC,"12x3"])),
  d("Día 3", b(75,[STEP,"12x3",UNI],[FLEX,"8-8-8","Apoyá las manos en el banco si no llegás."]), b(75,[RDLM,"15x3"],[REM,"12x3",UNI]), b(60,[PAJ,"15x3"],[GOB,"15x3"]), b(45,[PLL,"20sx3",UNIT],[MAR,"12x3"])) ] },

{ slug: "full-body-express-3d", name: "Full body express, 40 minutos", goal: "recomposicion", level: "intermediate", minutes: 40, weeks: 8,
  equipment: ["barra","mancuernas","maquina","polea","peso_corporal"],
  description: "Dos circuitos de tres ejercicios por día, con poco descanso. Para cuando el tiempo es lo que falta.",
  days: [
  d("Día 1", b(75,[GOB,"15x4"],[PBM,"12x4"],[REP,"12x4"]), b(60,[FEM,"15x3"],[LAT,"15x3"],[PL,"40sx3"])),
  d("Día 2", b(75,[RDL,"12x4"],[PMM,"12x4"],[JAL,"12x4"]), b(60,[ZAN,"12x3",UNI],[TRI,"15x3"],[PAL,"12x3",UNI])),
  d("Día 3", b(75,[PRE,"15x4"],[REMQ,"12x4"],[PIM,"12x4"]), b(60,[PUE,"20x3"],[CBM,"12x3"],[PLL,"30sx3",UNIT])) ] },

{ slug: "descenso-sin-impacto-3d", name: "Descenso de peso sin impacto", goal: "descenso_peso", level: "beginner", minutes: 50, weeks: 8,
  equipment: ["maquina","polea","mancuernas","cardio","banda","peso_corporal"],
  description: "Fuerza y cardio en los mismos bloques, sin saltos ni carrera. El descenso depende también de la alimentación: esto cuida el músculo y mejora el estado físico.",
  days: [
  d("Día 1", b(60,[PRE,"15x3"],[BICI,"90sx3",RIT]), b(60,[PMAQ,"12x3"],[REMQ,"12x3"],[MARCHA,"40sx3",RIT]), b(60,[PUE,"15x3"],[PL,"20sx3"]), s(60,CIN,"300sx2",RIT)),
  d("Día 2", b(60,[SIT,"12x3"],[ELI,"90sx3",RIT]), b(60,[JAL,"12x3"],[PMH,"12x3"],[BOX,"40sx3",RIT]), b(60,[ABD,"15x3"],[DB,"8x3",UNI]), s(60,BICI,"300sx2",RIT)),
  d("Día 3", b(60,[GOB,"12x3"],[CIN,"90sx3",RIT]), b(60,[REP,"12x3"],[PBAN,"15x3"],[LBAN,"30sx3"]), b(60,[FEMS,"12x3"],[PP,"8x3",UNI]), s(60,ELI,"300sx2",RIT)) ] },

{ slug: "descenso-sin-impacto-4d", name: "Descenso de peso sin impacto, etapa 2", goal: "descenso_peso", level: "beginner", minutes: 55, weeks: 8,
  equipment: ["maquina","polea","mancuernas","cardio","banda","peso_corporal"],
  description: "El paso siguiente: cuatro días, más trabajo por bloque y más cardio, siempre sin impacto.",
  days: [
  d("Día 1", b(60,[GOB,"15x3"],[BICI,"120sx3",RIT]), b(60,[PMAQ,"12x3"],[REP,"12x3"],[BOX,"45sx3",RIT]), b(45,[PUE,"20x3"],[PL,"30sx3"]), s(60,CIN,"300sx3",RIT)),
  d("Día 2", b(60,[RDLM,"12x3"],[ELI,"120sx3",RIT]), b(60,[JAL,"12x3"],[PMM,"12x3"],[MARCHA,"45sx3",RIT]), b(45,[ABD,"15x3"],[DB,"10x3",UNI]), s(60,BICI,"300sx3",RIT)),
  d("Día 3", b(60,[PRE,"15x3"],[REMO,"90sx3",RIT]), b(60,[PBM,"12x3"],[REMQ,"12x3"],[LBAN,"40sx3"]), b(45,[FEM,"15x3"],[PLL,"20sx3",UNIT]), s(60,ELI,"300sx3",RIT)),
  d("Día 4", b(60,[STEP,"10x3",UNI],[CIN,"120sx3",RIT]), b(60,[RBAN,"15x3"],[PMH,"12x3"],[BOX,"45sx3",RIT]), b(45,[FEMS,"15x3"],[PP,"10x3",UNI]), s(60,BICI,"300sx3",RIT)) ] },

{ slug: "descenso-fuerza-cardio-4d", name: "Descenso: fuerza y cardio", goal: "descenso_peso", level: "intermediate", minutes: 60, weeks: 10,
  equipment: ["barra","mancuernas","maquina","polea","kettlebell","cardio"],
  description: "Un básico con buena carga para sostener el músculo y circuitos densos de fuerza con cardio. Para quien ya tiene base.",
  days: [
  d("Día 1", b(90,[SQ,"10x4"],[REP,"12x4"]), b(60,[PBM,"12x3"],[SWING,"20x3"],[REMO,"60sx3",RIT]), b(45,[ZAN,"12x3",UNI],[PL,"40sx3"])),
  d("Día 2", b(90,[RDL,"10x4"],[PMM,"10x4"]), b(60,[JAL,"12x3"],[EXT,"15x3"],[BICI,"60sx3",RIT]), b(45,[TRINEO,"30sx3"],[PAL,"12x3",UNI])),
  d("Día 3", b(90,[HT,"12x4"],[PIM,"12x4"]), b(60,[REMQ,"12x3"],[GOB,"15x3"],[SOGA,"30sx3"]), b(45,[LAT,"15x3"],[PLL,"30sx3",UNIT])),
  d("Día 4", b(90,[BUL,"10x4",UNI],[JALN,"12x4"]), b(60,[PMAQ,"15x3"],[FEM,"15x3"],[ELI,"90sx3",RIT]), b(45,[GRAN,"40sx3"],[DB,"12x3",UNI])) ] },

{ slug: "salud-movilidad-2d", name: "Salud general y movilidad", goal: "salud", level: "beginner", minutes: 45, weeks: 8,
  equipment: ["maquina","polea","banda","cardio","peso_corporal"],
  description: "Dos días suaves de fuerza, equilibrio, movilidad y cardio. Ante una enfermedad o dolor, consultá antes con tu médico.",
  days: [
  d("Día 1", s(30,"Rotación torácica en cuadrupedia","8x2",UNI), b(60,[SIT,"10x3"],[RBAN,"12x3"]), b(60,[PMAQ,"12x2"],[PUE,"12x2"]), b(45,[PP,"8x2",UNI],[TAL,"12x2"]), s(60,BICI,"300sx2",RIT)),
  d("Día 2", s(30,"Estiramiento 90-90 de cadera","30sx2",UNIT), b(60,[PRE,"12x3"],[REP,"12x3"]), b(60,[PBAN,"12x2"],[LBAN,"20sx2"]), b(45,[DB,"8x2",UNI],[GRAN,"30sx2"]), s(60,CIN,"300sx2",RIT)) ] },

{ slug: "fuerza-full-body-3d", name: "Fuerza full body, 3 días", goal: "fuerza", level: "beginner", minutes: 65, weeks: 10,
  equipment: ["barra","mancuernas","maquina","polea","banco"],
  description: "Un básico pesado solo y con descanso completo, un segundo levantamiento y accesorios en bloques.",
  days: [
  d("Día 1 — Sentadilla", s(180,SQ,"6x4",FZA), s(150,PB,"6x3",FZA), b(75,[RDLM,"10x3"],[REP,"10x3"]), b(60,[LAT,"15x2"],[FEM,"12x2"]), b(45,[PL,"40sx3"],[TAL,"15x3"])),
  d("Día 2 — Peso muerto", s(180,PM,"5x4",FZA), s(150,PMB,"6x3",FZA), b(75,[PRE,"10x3"],[JALN,"10x3"]), b(60,[EXT,"12x2"],[TRI,"12x2"]), b(45,[PAL,"12x3",UNI],[ABD,"15x3"])),
  d("Día 3 — Press y pierna", s(180,PB,"6x4",FZA), s(150,SQ,"8x3",FZA), b(75,[HT,"10x3"],[REMQ,"10x3"]), b(60,[CBB,"12x2"],[FEMS,"12x2"]), b(45,[PLL,"30sx2",UNIT],[FP,"15x2"])) ] },

{ slug: "fuerza-full-body-4d", name: "Fuerza full body, 4 días", goal: "fuerza", level: "intermediate", minutes: 70, weeks: 12,
  equipment: ["barra","mancuernas","maquina","polea","banco","barra_fija"],
  description: "Los básicos se repiten en la semana con distinta carga: un día pesado y otro moderado.",
  days: [
  d("Día 1 — Sentadilla pesada", s(210,SQ,"5-5-4-4-3",FZA), s(150,PB,"8x3",FZA), b(75,[RDLM,"10x3"],[REP,"10x3"]), b(60,[FP,"15x3"],[FEM,"12x3"])),
  d("Día 2 — Banca pesada", s(210,PB,"5-5-4-4-3",FZA), b(90,[BUL,"8x3",UNI],[DOM,"6x3"]), b(75,[PMM,"10x3"],[FEMS,"10x3"]), b(60,[TRI,"12x3"],[PL,"45sx3"])),
  d("Día 3 — Peso muerto pesado", s(240,PM,"5-4-4-3-3",FZA), s(150,PMB,"6x3",FZA), b(75,[PRE,"10x3"],[JALN,"10x3"]), b(60,[LAT,"15x3"],[PAL,"12x3",UNI])),
  d("Día 4 — Press militar y sentadilla moderada", s(180,PMB,"5x4",FZA), s(150,SQ,"6x3",FZA), b(75,[HT,"8x3"],[REB,"8x3"]), b(60,[CBB,"10x3"],[TAL,"12x3"])) ] },

{ slug: "hipertrofia-empuje-traccion-3d", name: "Hipertrofia 3 días con pierna repartida", goal: "hipertrofia", level: "intermediate", minutes: 70, weeks: 10,
  equipment: ["barra","mancuernas","maquina","polea","banco"],
  description: "Empuje, tracción y torso, con trabajo de pierna en los tres días. Pensada para rendir con tres sesiones semanales.",
  days: [
  d("Día 1 — Empuje y cuádriceps", s(150,PB,"10-8-8-8",HIP), b(90,[PIM,"10x3"],[PRE,"12x3"]), b(75,[CRU,"15x3"],[EXT,"15x3"]), b(60,[LAT,"15x4"],[TRI,"12x4"])),
  d("Día 2 — Tracción y cadena posterior", s(150,RDL,"10-8-8-8",HIP), b(90,[JAL,"10x4"],[FEM,"12x4"]), b(75,[REP,"12x3"],[HT,"12x3"]), b(60,[FP,"15x3"],[CBM,"12x3"])),
  d("Día 3 — Torso y pierna", s(150,SQ,"10-8-8-8",HIP), b(90,[PIM,"10x4"],[REMQ,"10x4"]), b(75,[PMH,"12x3"],[FEMS,"12x3"]), b(60,[MAR,"12x3"],[TRC,"12x3"],[TAL,"15x3"])) ] },

{ slug: "hipertrofia-torso-pierna-4d", name: "Hipertrofia torso y pierna, 4 días", goal: "hipertrofia", level: "intermediate", minutes: 70, weeks: 10,
  equipment: ["barra","mancuernas","maquina","polea","banco"],
  description: "Torso y pierna dos veces por semana, con bloques agonista-antagonista en el torso.",
  days: [
  d("Día 1 — Torso A", s(150,PB,"10-8-8-8",HIP), b(90,[PIM,"10x3"],[JAL,"10x3"]), b(75,[CRU,"15x3"],[REP,"12x3"]), b(60,[LAT,"15x3"],[CBB,"12x3"],[TRI,"12x3"])),
  d("Día 2 — Pierna A", s(180,SQ,"10-8-8-8",HIP), b(90,[PRE,"12x3"],[FEM,"12x3"]), b(75,[EXT,"15x3"],[HT,"12x3"]), b(45,[TAL,"15x4"],[PL,"40sx4"])),
  d("Día 3 — Torso B", s(150,REB,"10-10-8-8",HIP), b(90,[PIB,"10x3"],[JALN,"12x3"]), b(75,[PMM,"10x3"],[PIC,"15x3"]), b(60,[FP,"15x3"],[MAR,"12x3"],[TRC,"12x3"])),
  d("Día 4 — Pierna B", s(180,RDL,"10-8-8-8",HIP), b(90,[BUL,"10x3",UNI],[FEMS,"12x3"]), b(75,[PRE,"15x3"],[ABD,"15x3"]), b(45,[TALS,"15x4"],[PAL,"12x4",UNI])) ] },

{ slug: "hipertrofia-empuje-traccion-pierna-5d", name: "Hipertrofia avanzada, 5 días", goal: "hipertrofia", level: "advanced", minutes: 75, weeks: 10,
  equipment: ["barra","mancuernas","maquina","polea","banco","barra_fija"],
  description: "Empuje, tracción y pierna, más una segunda vuelta de torso y pierna. Con dropset al final, en máquina o polea.",
  days: [
  d("Día 1 — Empuje", s(180,PB,"8-8-6-6",HIP), s(120,PIM,"10x3",HIP), s(75,CRU,"15x3",DROP), b(75,[PMM,"10x3"],[TRI,"12x3"]), b(60,[LAT,"20x3"],[TRC,"12x3"])),
  d("Día 2 — Tracción", s(150,DOM,"8x4",HIP), s(120,REB,"10x3",HIP), s(75,PIC,"15x3",DROP), b(75,[REP,"12x3"],[CBB,"10x3"]), b(60,[FP,"20x3"],[MAR,"12x3"])),
  d("Día 3 — Pierna, énfasis cuádriceps", s(180,SQ,"8-8-6-6",HIP), b(120,[PRE,"12x3"],[FEM,"12x3"]), s(75,EXT,"20x3",DROP), b(75,[ZAN,"12x4",UNI],[TAL,"15x4"]), s(60,PL,"45sx3")),
  d("Día 4 — Torso", s(150,PIB,"8x4",HIP), b(90,[JALN,"10x4"],[PMH,"10x4"]), b(75,[REMQ,"12x3"],[PBM,"12x3"]), b(60,[PAJ,"15x3"],[CBP,"15x3"],[TRI,"15x3"])),
  d("Día 5 — Pierna, énfasis cadena posterior", s(180,RDL,"8x4",HIP), b(120,[HT,"10x4"],[EXT,"15x4"]), s(75,FEMS,"15x3",DROP), b(75,[BUL,"10x4",UNI],[TALS,"15x4"]), s(60,PAL,"12x3",UNI)) ] },

{ slug: "hibrida-fuerza-resistencia-4d", name: "Híbrida: fuerza y resistencia", goal: "resistencia", level: "intermediate", minutes: 65, weeks: 10,
  equipment: ["barra","mancuernas","maquina","polea","cardio"],
  description: "Fuerza primero y resistencia al final, para progresar en las dos. El cardio son series de 5 minutos que podés encadenar.",
  days: [
  d("Día 1", s(150,SQ,"6x4",FZA), b(75,[PBM,"10x3"],[FEM,"12x3"]), b(60,[REP,"12x3"],[PL,"40sx3"]), s(60,BICI,"300sx4",RIT)),
  d("Día 2", s(150,PB,"6x4",FZA), b(75,[BUL,"10x3",UNI],[JAL,"10x3"]), b(60,[LAT,"15x3"],[PAL,"12x3",UNI]), s(90,REMO,"180sx5","Fuerte: 8 de 10 de esfuerzo.")),
  d("Día 3", s(180,PM,"5x4",FZA), b(75,[PMM,"10x3"],[EXT,"12x3"]), b(60,[REMQ,"12x3"],[DB,"12x3",UNI]), s(60,CIN,"300sx4",RIT)),
  d("Día 4", b(60,[GOB,"15x4"],[PMAQ,"15x4"],[REMO,"60sx4",RIT]), b(60,[GRAN,"40sx3"],[STEP,"12x3",UNI],[SOGA,"30sx3"]), s(60,ELI,"300sx3",RIT)) ] },

{ slug: "potencia-contraste-3d", name: "Potencia y contraste para deportistas", goal: "potencia", level: "advanced", minutes: 65, weeks: 8,
  equipment: ["barra","mancuernas","cajon","accesorios","polea","maquina"],
  description: "Saltos y lanzamientos al inicio y contraste con el básico. Sólo con buena base de fuerza, técnica de aterrizaje y sin lesiones activas.",
  days: [
  d("Día 1 — Pierna vertical", b(60,[POGO,"10x3"],[MBP,"6x3",EXP]), b(180,[SQ,"4x4",FZA],[CMJ,"4x4",EXP + " Descansá 1 minuto antes de saltar."]), b(90,[PBM,"8x3"],[REP,"8x3"]), b(60,[FEM,"10x3"],[PAL,"10x3",UNI])),
  d("Día 2 — Torso y cadera", b(60,[BJ,"4x3",EXP],[SLAM,"6x3",EXP]), b(180,[PB,"4x4",FZA],[MBP,"4x4",EXP]), b(90,[BUL,"6x3",UNI],[JALN,"8x3"]), b(60,[HT,"8x3"],[PLL,"30sx3",UNIT])),
  d("Día 3 — Horizontal", b(60,[POGO,"10x3"],[SLAM,"6x3",EXP]), b(180,[RDL,"5x4",FZA],[BROAD,"3x4",EXP + " Descansá 1 minuto antes de saltar."]), b(90,[PMM,"8x3"],[STEP,"8x3",UNI]), b(60,[REMQ,"10x3"],[PL,"40sx3"])) ] },
];
