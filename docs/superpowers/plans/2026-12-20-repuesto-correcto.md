# Repuesto Correcto · Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Permitir que un vendedor de climatización encuentre hasta tres referencias verificables a partir de una consulta informal, pidiendo aclaración si faltan datos.

**Architecture:** El navegador envía un CSV y una consulta al proceso local. Un único filtro comprueba código, voltaje y capacidad antes de ordenar con palabras, sinónimos o una combinación de sinónimos y E5. Un evaluador separado contrasta cada posición con la fila original y una clave reservada.

**Tech Stack:** Node.js 22.14+, módulos ES, Transformers.js 4.3.2, multilingual-e5-small ONNX q8 en CPU, HTML y CSS, Node Test Runner, Playwright 1.58.2 con Chromium.

---

[Diseño aprobado](../specs/2026-12-20-repuesto-correcto-design.md) · [Anexo técnico por tarea](2026-12-20-repuesto-correcto-anexo.md)

**Entregable de esta etapa, 20 de diciembre de 2026.** Piloto ejecutado en local. [Resultados y límites](../../aceptacion.md) · [Uso](../../../README.md). El anexo conserva el diseño inicial. El código incorpora la carga de E5 desde una ruta local explícita, el léxico ampliado y los controles de unidades. El piloto se concentra en capacitores simples y dobles, con códigos ficticios `RC-0001` a `RC-0100`. No incluye verificación de compatibilidad con equipos, recomendaciones de instalación, cotizaciones ni inventario.

## La demostración en 90 segundos

| Tiempo | Acción con el ejemplo incluido | Evidencia esperada |
| --- | --- | --- |
| 0–15 s | Abrir la demo y escribir «capacitor de 35» | Pregunta por el voltaje, sin fichas |
| 15–35 s | Completar «capacitor de 35 440 V ovalado» | RC-0001 primero, 35 µF, 440 V, registro 2 |
| 35–50 s | Cambiar a «capacitor de 35 + 5 440 V ovalado» | RC-0002 primero, registro 3. RC-0001 desaparece |
| 50–65 s | Consultar «RC-0001 370 V» | Aviso de conflicto y ninguna alternativa |
| 65–90 s | Comparar «35 µF 440 V oval» con los tres métodos | Mostrar palabras compartidas, sinónimos o similitud según el caso. Contrastar con el CSV y el informe |

## Esfuerzo y dependencias

Estimación de **25 horas de trabajo** para una persona, dentro del rango original de 20–28 h. Las descargas, la espera de una segunda revisión y la validación con un distribuidor se planifican aparte.

| Bloque | Tareas | Horas | Punto de control |
| --- | --- | ---: | --- |
| Datos | 1–2 | 5 | Catálogo íntegro y reserva congelada |
| Decisión y orden | 3–4 | 6 | Ninguna coincidencia numérica aproximada |
| Modelo local | 5 | 3 | E5 real sin red y casos de desarrollo aprobados |
| Mostrador | 6–7 | 5 | Flujo local probado en dos tamaños |
| Evaluación | 8–9 | 6 | Informe con resultado reproducible y decisión |

Orden recomendado de ejecución del 1 al 9. La tarea 8 puede abordarse después de la 4 si se retrasa la descarga del modelo. La aceptación requiere todas las anteriores.

## Mapa de archivos y procedencia

| Componentes | Responsabilidad y precedente |
| --- | --- |
| `src/read-csv.mjs`, `src/catalog.mjs` | Copiar únicamente el lector de Orbit API en la revisión fijada. El adaptador exige el esquema del piloto y conserva número de registro |
| `scripts/fixtures.mjs`, `data/demo.csv`, `eval/questions.json`, `eval/key.json`, `eval/manifest.sha256` | Generar, revisar y congelar ejemplos por separado. La interfaz solo tiene acceso al catálogo |
| `src/filter.mjs`, `src/search.mjs` | Resolver incertidumbre como en `public/review.mjs` de Alcance Voz. Seleccionar y ordenar sin aproximar cifras ni SKU |
| `src/model.mjs`, `scripts/model.mjs` | Adaptar la carga de `speech.mjs` de Alcance Voz. E5 genera vectores. El proyecto implementa reglas, puntuación y evaluación |
| `server.mjs`, `public/index.html`, `public/style.css`, `public/app.mjs` | Adaptar rutas permitidas y descarte de respuestas obsoletas de Pliego al Día |
| `src/gate.mjs`, `scripts/check.mjs`, `docs/aceptacion.md` | Adaptar los controles de IDs y códigos de salida de Orbit Eval. Mantener percentiles de rango más próximo como en Orbit API |
| `tests/*.test.mjs`, `tests/offline.mjs`, `tests/browser.mjs`, `.github/workflows/check.yml` | Pruebas rápidas, modelo real desconectado y navegador. El flujo queda como archivo local hasta una futura publicación |

**Contrato estable.** Cada fila contiene `{sku,desc,uf,v,row}`. Una búsqueda entrega `{method,state,reason,items}`. Cada elemento conserva la fila y puede añadir `why` y `score`. El navegador muestra el motivo. La puntuación ordena candidatos y nunca se interpreta como probabilidad de compatibilidad.

**Separación de datos.** Las 40 positivas contienen 4 consultas por código y 36 por descripción. Las 10 negativas contienen 5 conflictos de código y 5 combinaciones ausentes. Hay diez grupos de diez referencias con las mismas cifras dentro de cada grupo. Las pruebas de aclaración se miden aparte. El generador y el diccionario se podrán inspeccionar al publicar, por lo que esta reserva sintética no constituye una validación comercial independiente.

## Ejecución paso a paso

Trabajar desde la raíz de `repuesto-correcto`. Al iniciar la implementación usar `git switch -c codex/piloto-repuesto-correcto` sobre el plan aprobado. Cada enlace lleva al código exacto de prueba e implementación dentro del anexo. Ejecutar primero la prueba roja y comprobar la causa. Si falla por otro motivo, corregir el entorno antes de avanzar. Al completar un bloque, repetir las pruebas previas con `npm test`. Si se marcan casillas en el documento, incluir también el plan en el commit de ese bloque.

### 1. Importar un catálogo sin perder un solo atributo · 2 h

**Crear** `package.json`, `package-lock.json`, `.gitignore`, `src/read-csv.mjs`, `src/catalog.mjs`, `docs/origen.md`.

**Prueba** `tests/catalog.test.mjs` · [Prueba y código de la tarea 1](2026-12-20-repuesto-correcto-anexo.md#tarea-1)

- [x] Crear las carpetas con `mkdir -p src scripts data tests public eval docs`. Usar Node 22.14+ y revisar `git status --short` antes de iniciar.
- [x] Guardar la prueba del anexo en `tests/catalog.test.mjs`.
- [x] Ejecutar `node --test tests/catalog.test.mjs`. Debe fallar porque falta src/catalog.mjs.
- [x] Verificar el lector en el commit fijado de Orbit API y registrar el origen. Si el hash difiere, detener la copia y revisar la revisión.
- [x] Guardar el esquema y el adaptador del anexo. Probar el límite de filas y el rechazo de una importación parcial.
- [x] Generar el archivo de bloqueo con `npm install --package-lock-only` y ejecutar `npm ci`. Se espera una instalación reproducible. El modelo se descarga en la tarea 5.
- [x] Repetir `node --test tests/catalog.test.mjs`. Debe terminar con código 0. Comprobar que se conservan comas y ceros, se rechazan encabezados, medidas y códigos inválidos.
- [x] Revisar el cambio y guardarlo en Git.

```sh
git add tests/catalog.test.mjs package.json package-lock.json .gitignore src/read-csv.mjs src/catalog.mjs docs/origen.md
git diff --cached --check && git commit -m "feat: valida el catálogo de capacitores con el lector de Orbit"
```

### 2. Congelar los 100 artículos y las 50 consultas · 3 h

**Crear** `scripts/fixtures.mjs`, `data/demo.csv`, `eval/questions.json`, `eval/key.json`, `eval/manifest.sha256`.

**Prueba** `tests/data.test.mjs` · [Prueba y código de la tarea 2](2026-12-20-repuesto-correcto-anexo.md#tarea-2)

- [x] Guardar la prueba del anexo en `tests/data.test.mjs`.
- [x] Ejecutar `node --test tests/data.test.mjs`. Debe fallar porque no existe data/demo.csv.
- [x] Guardar los grupos y las variantes sintéticas del anexo. Confirmar que los tres primeros artículos reproducen el ejemplo del diseño.
- [x] Generar los archivos con `node scripts/fixtures.mjs` una sola vez. Revisar las 50 etiquetas contra el CSV antes de congelarlas.
- [x] Ejecutar el comando de sellado del anexo. A partir de aquí, desarrollar con casos propios y sin abrir la clave. La reserva es reproducible y visible en Git, así que la evidencia será exploratoria.
- [x] Verificar `shasum -a 256 -c eval/manifest.sha256`. Esperar tres líneas con `OK`. Un cambio exige una nueva versión de la reserva y resultados separados.
- [x] Repetir `node --test tests/data.test.mjs`. Debe terminar con código 0. Comprobar que 100 SKU únicos, 50 IDs únicos, 40 objetivos válidos y diez incompatibilidades justificadas.
- [x] Revisar el cambio y guardarlo en Git.

```sh
git add tests/data.test.mjs scripts/fixtures.mjs data/demo.csv eval/questions.json eval/key.json eval/manifest.sha256
git diff --cached --check && git commit -m "test: separa catálogo, consultas y clave de evaluación sintética"
```

### 3. Resolver dudas y contradicciones antes de buscar · 3 h

**Crear** `src/filter.mjs`.

**Prueba** `tests/filter.test.mjs` · [Prueba y código de la tarea 3](2026-12-20-repuesto-correcto-anexo.md#tarea-3)

- [x] Guardar la prueba del anexo en `tests/filter.test.mjs`.
- [x] Ejecutar `node --test tests/filter.test.mjs`. Debe fallar porque falta src/filter.mjs.
- [x] Usar las tres filas de desarrollo del diseño. Añadir dos consultas con voltajes incompatibles y una unidad ajena a la familia.
- [x] Separar código, capacidad y voltaje. Restringir la abreviatura sin unidad al patrón aprobado y rechazar residuos numéricos.
- [x] Aplicar filtros por igualdad. Verificar que el orden de los sumandos de una capacidad doble se conserva.
- [x] Comprobar la vía directa de código, la petición de datos y el límite de tres en búsquedas sin descriptor.
- [x] Repetir `node --test tests/filter.test.mjs`. Debe terminar con código 0. Comprobar que cada entrada devuelve el estado esperado y ninguna ambigüedad conserva tarjetas.
- [x] Revisar el cambio y guardarlo en Git.

```sh
git add tests/filter.test.mjs src/filter.mjs
git diff --cached --check && git commit -m "feat: preserva referencias y capacidades simples o dobles"
```

### 4. Comparar las tres formas de ordenar las mismas filas · 3 h

**Crear** `src/search.mjs`.

**Prueba** `tests/search.test.mjs` · [Prueba y código de la tarea 4](2026-12-20-repuesto-correcto-anexo.md#tarea-4)

- [x] Guardar la prueba del anexo en `tests/search.test.mjs`.
- [x] Ejecutar `node --test tests/search.test.mjs`. Debe fallar porque falta src/search.mjs.
- [x] Ejecutar primero un doble de embeddings determinista. Mantenerlo dentro de las pruebas.
- [x] Aplicar Dice a conjuntos de palabras. En el segundo método normalizar cada término con el léxico de desarrollo.
- [x] Combinar ambas señales en el híbrido. Registrar el motivo por fila y rechazar vectores defectuosos.
- [x] Comprobar en desarrollo consultas informales y ausencias. Antes de la tarea 8 fijar los parámetros elegidos en Git. No optimizar contra la reserva.
- [x] Repetir `node --test tests/search.test.mjs`. Debe terminar con código 0. Comprobar que el espía solo ve filas elegibles, las listas tienen hasta tres elementos y el empate respeta el SKU.
- [x] Revisar el cambio y guardarlo en Git.

```sh
git add tests/search.test.mjs src/search.mjs
git diff --cached --check && git commit -m "feat: compara recuperación literal, normalizada e híbrida"
```

### 5. Preparar E5 y demostrar que funciona desconectado · 3 h

**Crear** `src/model.mjs`, `scripts/model.mjs`, `tests/offline.mjs`.

**Prueba** `tests/model.test.mjs` · [Prueba y código de la tarea 5](2026-12-20-repuesto-correcto-anexo.md#tarea-5)

- [x] Guardar la prueba del anexo en `tests/model.test.mjs`.
- [x] Ejecutar `node --test tests/model.test.mjs`. Debe fallar porque falta src/model.mjs.
- [x] Fijar la [revisión de los pesos ONNX](https://huggingface.co/Xenova/multilingual-e5-small/commit/761b726dd34fb83930e26aab4e9ac3899aa1fa78). Adaptar la inicialización de `speech.mjs` de Alcance Voz a extracción de características.
- [x] Ejecutar `node tests/offline.mjs` sin pesos en una instalación limpia. Esperar error local, sin descarga.
- [x] Ejecutar `npm run model` con red una vez. Esperar `E5 preparado`. Desconectar la red y ejecutar `node tests/offline.mjs`. Debe imprimir `384` y terminar correctamente. Si falla el negativo de desarrollo, comparar los cosenos, ajustar `minCos` y repetir hasta excluirlo sin perder los cuatro primeros puestos correctos.
- [x] Medir arranque y búsquedas por separado. Si falla la carga, dejar habilitados los dos modos léxicos. Nunca sustituir el vector real en el informe.
- [x] Repetir `node --test tests/model.test.mjs`. Debe terminar con código 0. Comprobar que el cargador simulado se recupera tras un fallo y reutiliza el modelo.
- [x] Revisar el cambio y guardarlo en Git.

```sh
git add tests/model.test.mjs src/model.mjs scripts/model.mjs tests/offline.mjs
git diff --cached --check && git commit -m "feat: prepara E5 local con revisión fija y caché en memoria"
```

### 6. Servir la búsqueda en el equipo del vendedor · 2 h

**Crear** `server.mjs`.

**Prueba** `tests/server.test.mjs` · [Prueba y código de la tarea 6](2026-12-20-repuesto-correcto-anexo.md#tarea-6)

- [x] Guardar la prueba del anexo en `tests/server.test.mjs`.
- [x] Ejecutar `node --test tests/server.test.mjs`. Debe fallar porque falta server.mjs.
- [x] Tomar la lista cerrada de rutas de Pliego al Día y añadir `POST /api/search`. Mantener la escucha exclusiva en `127.0.0.1`.
- [x] Limitar archivo y consulta. Rechazar un origen externo, JSON inválido y rutas que expongan la clave.
- [x] Inyectar un modelo ausente en la prueba y exigir un aviso explícito para el híbrido. Verificar que el método informado coincide con el solicitado.
- [x] Repetir `node --test tests/server.test.mjs`. Debe terminar con código 0. Comprobar que respuestas 200, 400, 403, 404, 413 y 503 según el caso.
- [x] Revisar el cambio y guardarlo en Git.

```sh
git add tests/server.test.mjs server.mjs
git diff --cached --check && git commit -m "feat: sirve catálogo y búsqueda por loopback"
```

### 7. Probar lo que ve el vendedor en escritorio y móvil · 3 h

**Crear** `public/index.html`, `public/style.css`, `public/app.mjs`.

**Prueba** `tests/browser.mjs` · [Prueba y código de la tarea 7](2026-12-20-repuesto-correcto-anexo.md#tarea-7)

- [x] Ejecutar `npx playwright install chromium` una vez para preparar el navegador.
- [x] Guardar la prueba del anexo en `tests/browser.mjs`.
- [x] Ejecutar `npm run test:ui`. Debe fallar porque la página todavía no ofrece el campo de consulta.
- [x] Construir una pantalla con CSV de ejemplo, carga local, método, pregunta y lista de resultados. Mostrar siempre los atributos y el registro de origen.
- [x] Aplicar el contador de generación y cancelación de Pliego al Día. Simular una respuesta que llega después de modificar la consulta.
- [x] Verificar a 1360 y 390 px la búsqueda simple, la doble, la aclaración, el conflicto y el CSV inválido. Comprobar el recorrido híbrido real en la tarea 9.
- [x] Repetir `npm run test:ui`. Debe terminar con código 0. Comprobar que los dos tamaños muestran las referencias correctas y limpian fichas antiguas, sin tráfico externo.
- [x] Revisar el cambio y guardarlo en Git.

```sh
git add tests/browser.mjs public/index.html public/style.css public/app.mjs
git diff --cached --check && git commit -m "feat: muestra evidencia y dudas en el mostrador local"
```

### 8. Bloquear errores en cualquier posición de la lista · 3 h

**Crear** `src/gate.mjs`.

**Prueba** `tests/gate.test.mjs` · [Prueba y código de la tarea 8](2026-12-20-repuesto-correcto-anexo.md#tarea-8)

- [x] Guardar la prueba del anexo en `tests/gate.test.mjs`.
- [x] Ejecutar `node --test tests/gate.test.mjs`. Debe fallar porque falta src/gate.mjs.
- [x] Crear un conjunto de control independiente de la reserva. Construir el borde exacto de 36 aciertos frente a 32.
- [x] Adaptar los estados de Orbit Eval. Salida `0` si cumple, `1` si no alcanza los criterios o hay errores críticos y `2` si la evidencia está incompleta o dañada.
- [x] Inyectar la fila de 370 V en el tercer puesto de una búsqueda de 440 V. Comprobar que el fallo queda identificado por método, ID y posición.
- [x] Ensayar un ID duplicado, una respuesta omitida, una aclaración en un negativo, un acierto menos y una mejora neta insuficiente.
- [x] Repetir `node --test tests/gate.test.mjs`. Debe terminar con código 0. Comprobar que se distinguen éxito, bloqueo e informe inválido incluso cuando el primer candidato es correcto.
- [x] Revisar el cambio y guardarlo en Git.

```sh
git add tests/gate.test.mjs src/gate.mjs
git diff --cached --check && git commit -m "test: exige evidencia por posición, método e ID"
```

### 9. Medir el piloto real y documentar la decisión · 3 h

**Crear** `scripts/check.mjs`, `README.md`, `README.en.md`, `docs/aceptacion.md`, `.github/workflows/check.yml`.

**Prueba** `tests/acceptance.test.mjs` · [Prueba y código de la tarea 9](2026-12-20-repuesto-correcto-anexo.md#tarea-9)

- [x] Guardar la prueba del anexo en `tests/acceptance.test.mjs`.
- [x] Ejecutar `node --test tests/acceptance.test.mjs`. Debe fallar porque falta scripts/check.mjs.
- [x] Ejecutar `mkdir -p .github/workflows` y guardar los dos README, el ejecutor y el flujo localmente. El flujo rápido usa pruebas sin modelo. No anuncia bloqueos remotos.
- [x] Ejecutar `npm test && npm run test:ui && node tests/offline.mjs`. Detener la medición si cualquiera falla. Arrancar `npm start` y abrir `http://127.0.0.1:4320` en el navegador y realizar el guion de 90 segundos con el modelo real.
- [x] Guardar primero el ejecutor con `git add scripts/check.mjs tests/acceptance.test.mjs README.md README.en.md .github/workflows/check.yml && git commit -m "test: prepara la aceptación local con E5"`. Después lanzar `npm run check`. Registrar versión, entorno y duración de preparación. Distinguir resultado técnico 0 o 1 de entrada inválida 2. Si sale 2, reparar el entorno sin cambiar las etiquetas y repetir.
- [x] Revisar `runs/result.json` frente al CSV. Comprobar en `docs/aceptacion.md` el ejemplo medido de cercanía vectorial. Añadir las observaciones de la demo con SKU esperado y observado. Distinguir el empate inducido en texto limpio de una confusión en resultados reales. Confirmar que la tabla tiene tres filas y revisar pérdidas frente al diccionario.
- [x] Repetir `node --test tests/acceptance.test.mjs`. Debe terminar con código 0. Comprobar que una reserva inexistente produce salida 2 y las guías contienen los comandos locales.
- [x] Revisar el cambio y guardarlo en Git.

```sh
git add tests/acceptance.test.mjs scripts/check.mjs README.md README.en.md docs/aceptacion.md .github/workflows/check.yml
git diff --cached --check && git commit -m "docs: registra resultados medidos y decisión sobre la búsqueda híbrida"
```

- [x] Repetir la instalación en una copia local limpia y comparar IDs y métricas de recuperación. Si hay discrepancias, conservar los dos informes y explicar la diferencia antes de dar por concluida la evaluación.

```sh
copy=$(mktemp -d)
git clone --local . "$copy/repuesto"
(cd "$copy/repuesto" && npm ci && npm run model && npm test && npm run test:ui && npm run check)
```

La copia debe reproducir el código de salida y los aciertos de la primera medición. Comparar `runs/result.json` en ambas raíces. La latencia puede variar.

## Decisión después de medir

| Verificación | Interpretación y acción |
| --- | --- |
| Faltan pesos, IDs, integridad o mediciones | Salida 2. Invalidar la corrida. Mantenerla separada de una evaluación completa |
| Una sola fila contradice la clave, se inventa o se repite | Salida 1. Bloquear aunque el primer resultado y todas las demás consultas sean correctos |
| Algún método deja pasar un negativo o devuelve una aclaración en lugar de bloquear | Salida 1. Exigir 10/10 sin coincidencias en cada método |
| Híbrido por debajo de 36/40 o con menos de cuatro aciertos netos adicionales frente a palabras | Salida 1. Registrar resultados completos, investigar con ejemplos nuevos y conservar la reserva original |
| Cumple los controles anteriores | Salida 0. Comparar los aciertos y las pérdidas frente a sinónimos, además del tiempo de respuesta |
| El diccionario empata o gana al híbrido | Priorizar normalización del catálogo en la prueba comercial, incluso si el híbrido consiguió salida 0 |

Para cada método, contar **falso bloqueo** cuando una positiva queda sin candidatos. Un SKU incorrecto con lista no vacía cuenta como fallo de recuperación. Usar el mismo conjunto y orden, con un calentamiento por método y una medición por consulta. Para 50 latencias ordenadas, tomar las posiciones 25 y 48 para p50 y p95. Informar carga e indexación por separado. El costo de API es cero en ejecución local, el costo por acierto queda indeterminado con cero aciertos y el cómputo del equipo queda sin valorar.

### Cierre local

- [x] Comprobar `git status --short` y `git ls-files .models runs node_modules`. Ambas salidas deben estar vacías después del último commit.
- [x] Conservar el informe de aceptación con el commit evaluado y sus límites. Una nueva evaluación sobre los mismos datos tras ver los errores sirve para regresión. Para estimar generalización, preparar otra reserva.
- [x] Comprobar los README en ambos idiomas y registrar el recorrido de la demo. Reservar la publicación, la grabación pública y la protección de ramas para una autorización posterior.
- [ ] Antes de una decisión comercial, pedir una segunda lectura humana de las etiquetas y preparar otra reserva.
- [ ] Antes de integrar con Alcance, solicitar a un distribuidor un catálogo autorizado y medir en consultas equivalentes el tiempo hasta identificar la referencia correcta, los errores y las aclaraciones con y sin el buscador.
