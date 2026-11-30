# Criterios de diseño de las rutinas oficiales

Estado: **propuesto**, a revisar por Germán antes de rehacer el seed.

Para qué: el seed de `supabase/seed_official_routines.sql` salió sin criterio
declarado y no respeta la forma de trabajar de la marca. Este documento fija las
reglas, con el respaldo que las sostiene, para que el seed se derive de acá y no
al revés.

Dos fuentes, en este orden:

1. **El criterio de Germán.** Es el que manda. La literatura da rangos; adentro
   de esos rangos decide el entrenador.
2. **La evidencia.** Sirve para no salirse de rango y para poder defender cada
   número si alguien pregunta.

---

## 1. Lo que hace hoy el seed, y por qué está mal

Comparando contra las rutinas reales de la cuenta (ej. "Nicolas Gelmi"):

| | Seed actual | Rutinas reales | Regla |
|---|---|---|---|
| Ejercicios por día | 4 en las de fuerza | 6 a 8 | **6 a 8**, nunca 4 |
| Bloques / superseries | Ninguno | Todo en bloques A/B/C de 2–3 | **Bloques siempre que se pueda** |
| Series en los básicos | Fijas (8-8-8) | Pirámide (12-10-8-8, 15-12-10) | **Pirámide descendente** |
| Agarre en día de peso muerto | Remo con barra + dominadas | — | **Un solo ejercicio de grip fuerte** |
| Variación de estímulo | Repite barra en días seguidos | Barra un día, mancuerna el otro | **Alternar implemento y ángulo** |

Cuatro ejercicios en una rutina de 3 días es poco: no llega al volumen semanal
con el que la evidencia muestra respuesta, y deja la sesión en media hora.

---

## 2. Reglas

### 2.1 Estructura de la sesión

- **6 a 8 ejercicios** por sesión. Es lo que llena una hora real de gimnasio.
  Con bloques o circuitos puede bajar a 6; todo por separado, 8 estira la sesión.
- **Bloque A siempre arranca con el básico pesado**: sentadilla, peso muerto
  (convencional o rumano), hip thrust, press banca o press militar.
- **Los de fuerza máxima no van en superserie.** El primer ejercicio del día va
  solo, con descanso completo. A partir del segundo, bloques.
- **Bloques de 2 o 3 ejercicios**, combinando:
  - agonista con antagonista (empuje con tirón), o
  - miembro inferior con miembro superior.
- **Variar el estímulo entre días.** Si el lunes fue barra, el jueves mancuerna.
  Cambiar ángulos: plano, inclinado, declinado; agarre prono, neutro, supino.
- **Día de peso muerto: cuidar el grip.** Un solo ejercicio que exija agarre
  fuerte (remo o dominadas), no dos. El resto, máquina o polea.

### 2.2 Por objetivo

| Objetivo | Ejercicios/día | Básicos | Accesorios | Descanso |
|---|---|---|---|---|
| **Fuerza** | 6–8 | 1–2, pirámide 12-10-8-8 o 15-12-10 | 3×12–15 en bloque | 150–210s básico, 90s bloque |
| **Hipertrofia** | 6–8 | 1, pirámide | 3 ejercicios por músculo objetivo (4 si es avanzado) | 90–120s |
| **Recomposición** | 6–8 | 1 | series largas, bloques de 3 | 45–75s |
| **Resistencia** | 6–8 | — | circuitos de 3, reps altas | 30–45s |

### 2.3 Hipertrofia, detalle

- **Mínimo 3 ejercicios** para el músculo que se quiere hacer crecer ese día.
- **Máximo 4**, y sólo en avanzado.
- Jugar con series y repeticiones entre ejercicios del mismo músculo: uno
  pesado en 8, uno medio en 12, uno de bombeo en 15–20.
- **Dropset sólo en avanzado**, y sólo en el último ejercicio del músculo, donde
  la ejecución es más segura (máquina o polea, no barra libre).

### 2.4 Híbrido y cardio

- El cardio va **al final de la sesión**, nunca antes del trabajo de fuerza.
- Si la sesión supera los 30 minutos de cardio, conviene separarlo en otro
  momento del día.

---

## 3. El respaldo

### Volumen
Hay relación dosis-respuesta entre series semanales por grupo muscular e
hipertrofia, con resultados favorables por encima de ~9–10 series semanales
([Schoenfeld, Ogborn y Krieger, 2017](https://pubmed.ncbi.nlm.nih.gov/27433992/)).
Revisiones posteriores ubican el rango útil en **12–20 series semanales por
grupo** en hombres jóvenes entrenados, sin diferencias claras entre volumen
moderado y alto para cuádriceps y bíceps
([revisión de volúmenes](https://jhk.termedia.pl/A-Systematic-Review-of-the-Effects-of-Different-Resistance-Training-Volumes-on-Muscle,158681,0,2.html)).

**Por qué importa acá:** con 4 ejercicios y 3 series, una rutina de 3 días no
llega a ese rango en casi ningún grupo. Con 6–8 ejercicios sí.

### Frecuencia
A volumen igualado, 2 y 3 sesiones semanales dan resultados similares: lo que
manda es el volumen semanal total, no cómo se reparte
([Schoenfeld, Grgic y Krieger, 2019](https://pubmed.ncbi.nlm.nih.gov/30558493/)).

**Por qué importa acá:** justifica tener rutinas de 3, 4 y 5 días sin que una
sea "la buena". El que entrena 3 días no está condenado, siempre que el volumen
por sesión alcance.

### Descansos
Un metaanálisis bayesiano encontró un beneficio pequeño para descansos
**mayores a 60 s**, sin diferencias apreciables pasados los 90 s
([Singer et al., 2024](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11349676/)).

**Por qué importa acá:** 90 s en los bloques de hipertrofia está bien elegido.
Los 150–210 s de los básicos de fuerza son por recuperación neural, no por
hipertrofia, y ahí la referencia es otra.

### Superseries agonista-antagonista
Un metaanálisis de 2025 concluye que las superseries **acortan la sesión sin
perder volumen, activación, fuerza ni hipertrofia**, con una mejora grande en
eficiencia (SMD 1.74). El subgrupo agonista-antagonista permite completar más
repeticiones y preserva mejor el volumen que emparejar el mismo grupo muscular
([Zhang et al., Sports Medicine, 2025](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12011898/)).

**Por qué importa acá:** es el respaldo directo de trabajar en bloques. Y
también dice por qué el bloque se arma **agonista con antagonista**, y no dos
ejercicios del mismo músculo.

### Dropsets
Producen hipertrofia comparable a las series tradicionales **en la mitad o un
tercio del tiempo**, a costa de más esfuerzo percibido, lactato y fatiga
neuromuscular ([Sødal et al., 2023](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10390395/)).
La base de evidencia es chica: seis estudios.

**Por qué importa acá:** sostiene usarlos, y también sostiene reservarlos para
avanzados y para el final del músculo. La fatiga que generan no es gratis.

### Cardio y fuerza en la misma sesión
Hacer fuerza **antes** que el trabajo aeróbico da mejor resultado en fuerza de
tren inferior que el orden inverso (~6,9% de diferencia)
([Eddens et al., 2018](https://pubmed.ncbi.nlm.nih.gov/28917030/)).
La interferencia se concentra cuando ambas se hacen en la misma sesión y en
personas ya entrenadas, y más de 30 minutos de aeróbico produce caídas grandes
de fuerza ([revisión de secuencia](https://pubmed.ncbi.nlm.nih.gov/34878640/)).

**Por qué importa acá:** el cardio va al final, y si pasa de 30 minutos conviene
separarlo.

---

## 4. Cómo se traduce a la base

- Los bloques son `template_exercises.superset_group` (`'A'`, `'B'`, `'C'`…).
  Ya existe y el armador lo muestra como "Superserie" con 2 y "Circuito" con 3.
- La pirámide es el array `target_reps`: `{12,10,8,8}`. El texto `reps` se
  deriva, no se escribe a mano.
- El dropset no tiene columna propia: va en `technical_note` del ejercicio, con
  el texto explicando cómo ejecutarlo.
- El cardio final es un ejercicio más, con `measure_type='time'` y
  `target_seconds` cuando corresponde medirlo en minutos.

---

## 5. Lo que falta decidir

1. **Progresión entre semanas.** Hoy la rutina es la misma las 8 o 12 semanas.
   ¿Queremos que el objetivo de reps baje y el peso suba por semana, o se deja
   a criterio del que entrena?
2. **Semana de descarga.** `routine_assignments.deload_every_weeks` existe y la
   autoasignación hoy lo manda en `null`. ¿Cada cuántas semanas?
3. **Rutinas híbridas.** ¿Las agregamos como objetivo propio o alcanza con
   sumar cardio al final de las de recomposición?
4. **Bibliografía.** Para los parámetros de arriba no me hace falta cargar
   libros: los metaanálisis citados cubren volumen, frecuencia, descansos,
   superseries, dropsets y cardio. Si querés que la app **muestre** el respaldo
   al usuario, ahí sí conviene definir qué citamos y cómo.
