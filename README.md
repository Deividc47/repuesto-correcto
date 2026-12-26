# Repuesto Correcto

## Piloto web 1.0

[Probar en español](https://repuesto-correcto-dc.vercel.app/?lang=es) · [English demo](https://repuesto-correcto-dc.vercel.app/?lang=en) · [Usar en el expediente de Orbi Suite](https://orbi-suite-dc.vercel.app/tools/repuesto-correcto/?lang=es)

Busca «35 µF 440 V ovalado» y comprueba RC-0001 en el catálogo CSV. Una referencia contradictoria o sin medidas suficientes requiere revisión. La versión web usa filtros y sinónimos. El modelo semántico queda en local.

Usa datos ficticios. Cada dominio guarda sus propios resultados en el navegador. Para reunir los seis resúmenes y descargar el expediente JSON, abre la herramienta dentro de Orbi Suite.

Compila con Node.js 22.23.4, `npm ci` y `npm run build:web`. Publica únicamente `dist-web/`. Para comprobar las reglas, ejecuta `npm test`. La guía de abajo describe la instalación local completa.

![Piloto web de Repuesto Correcto](docs/web-1-es.png)

[![GitHub Actions](https://github.com/Deividc47/repuesto-correcto/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/Deividc47/repuesto-correcto/actions/workflows/check.yml)

[English](README.en.md) · [Resultados](docs/aceptacion.md) · [Vista móvil](docs/movil.png) · [Catálogo de ejemplo](data/demo.csv)

**Buscador local de repuestos para mostradores de climatización en República Dominicana.** Combina filtros de catálogo, vocabulario de mostrador y búsqueda semántica en español. Funciona sin conexión después de la instalación.

Un cliente pide «un capacitor de 35». El vendedor necesita saber el voltaje y distinguir un capacitor simple de **35 µF** de uno doble de **35+5 µF**. Repuesto Correcto pide el dato que falta y muestra hasta tres referencias con la descripción original, las medidas y el registro del CSV.

![El mostrador identifica RC-0001 en el registro 2 para una consulta de 35 µF, 440 V y cuerpo ovalado](docs/mostrador.png)

## ¿Cuánto aportó la búsqueda semántica?

Con el mismo catálogo de 100 artículos ficticios y las mismas 50 consultas, el híbrido recuperó **17 referencias más que las palabras solas y dos más que el diccionario**. Un acierto significa que el código esperado aparece entre los tres primeros candidatos.

| Método | Aciertos en 40 consultas | Positivas sin resultados | Incompatibilidades bloqueadas |
| --- | ---: | ---: | ---: |
| Palabras | 20/40 (50 %) | 19 | 10/10 |
| Sinónimos | 35/40 (87,5 %) | 5 | 10/10 |
| **Híbrido con E5** | **37/40 (92,5 %)** | **2** | **10/10** |

La [primera evaluación](docs/primera-medicion.md) obtuvo 31/40 y activó el bloqueo. Tras ampliar el vocabulario, repetimos las consultas sin cambiar las respuestas esperadas ni los umbrales. En la [prueba de regresión](docs/aceptacion.md), el híbrido se abstuvo dos veces y en otra consulta sugirió una pieza distinta con las mismas medidas. Falta medir el rendimiento con consultas nuevas de un distribuidor.

## Probar el mostrador

Con Node.js 22.14+ y npm, ejecuta lo siguiente en una terminal.

```sh
git clone https://github.com/Deividc47/repuesto-correcto.git
cd repuesto-correcto
npm ci
npm run model
npm start
```

Abre [127.0.0.1:4320](http://127.0.0.1:4320). La [preparación de E5](scripts/model.mjs) descarga unos 144 MiB una vez y comprueba cada archivo por SHA-256. Puedes omitir `npm run model` y seleccionar **Palabras** o **Sinónimos**. Ningún modo requiere claves de API.

| Escribe en el buscador | Qué comprobar |
| --- | --- |
| `capacitor de 35` | Pregunta por el voltaje y retira las fichas anteriores |
| `capacitor de 35 440 V ovalado` | RC-0001, registro 2 |
| `capacitor de 35 + 5 440 V ovalado` | RC-0002, registro 3. Desaparece RC-0001 |
| `RC-0001 370 V` | Detecta el conflicto y deja la lista vacía |
| `35 µF 440 V oval` | Cambia de método y vuelve a buscar para comparar «oval» con «ovalado» |

## Cómo funciona

1. **Validar el catálogo.** El [importador](src/catalog.mjs) conserva el número de registro y rechaza datos incompletos o referencias duplicadas.
2. **Filtrar antes de ordenar.** Las [reglas de la consulta](src/filter.mjs) conservan el código, el voltaje y las capacidades dobles en su orden original. Una referencia exacta puede bastar por sí sola.
3. **Comparar descripciones.** El [motor de búsqueda](src/search.mjs) calcula la similitud de Dice entre conjuntos de palabras. El segundo método normaliza expresiones como «imantado» y «con imán» mediante un [diccionario](src/lexicon.mjs).
4. **Ordenar los candidatos.** El híbrido combina la señal léxica (45 %) y la similitud coseno (55 %). Sin palabras coincidentes exige un coseno mínimo de 0,84. [Transformers.js ejecuta E5 en CPU](src/model.mjs) y produce vectores normalizados de 384 dimensiones. Los empates se resuelven por código.

**Por qué importa el orden.** Al retirar cifras y tipo, RC-0001 y RC-0002 tienen el mismo texto y un coseno de 1,0. El filtro distingue ambas piezas antes de que el modelo compare las descripciones. La compatibilidad con un equipo requiere verificación humana.

<details>
<summary><strong>Cargar otro CSV</strong></summary>

Archivo UTF-8 de hasta 64 KiB con 1–100 artículos y la cabecera indicada. Usa códigos únicos `RC-` seguidos de cuatro dígitos y medidas enteras positivas.

```csv
sku,descripcion,capacidad_uf,voltaje_v
RC-0001,Capacitor simple cuerpo ovalado,35,440
RC-0002,Capacitor doble cuerpo ovalado,35+5,440
```

El navegador entrega el archivo al [servidor local](server.mjs) en el mismo equipo. El proceso conserva una caché limitada de vectores en memoria. No escribe las consultas ni los CSV de usuarios en disco.

</details>

## Pruebas y control de cambios

El [flujo de GitHub Actions](.github/workflows/check.yml) ejecuta pruebas de Node, la evaluación con E5 y recorridos de Chromium en escritorio y móvil. El [evaluador](src/gate.mjs) comprueba **cada posición** contra el catálogo y la clave. Una pieza incompatible en tercer lugar bloquea el cambio aunque el primer resultado sea correcto.

- El híbrido debe acertar en al menos 36 de 40 consultas y superar en cuatro aciertos netos a la búsqueda literal.
- Cada método debe bloquear 10 de 10 incompatibilidades. Se admiten cero filas inventadas, alteradas, duplicadas o contradictorias.
- `npm run check` devuelve `0` si cumple, `1` si falla y `2` si la evidencia es inválida. El detalle de las 150 respuestas queda en `runs/result.json`.

```sh
npm test
npx playwright install chromium
npm run test:ui
npm run test:offline
npm run test:demo
npm run check
```

Las tres últimas pruebas requieren el modelo preparado. Las capturas de la demo se guardan en `runs/`.

[Diseño](docs/superpowers/specs/2026-12-20-repuesto-correcto-design.md) · [Plan de trabajo](docs/superpowers/plans/2026-12-20-repuesto-correcto.md) · [Componentes reutilizados y modelo](docs/origen.md)
