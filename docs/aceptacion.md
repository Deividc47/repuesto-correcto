# Evaluación sintética de Repuesto Correcto

Motor en 155365c0cd4eb59210558114fa5e3957e55b8963 · v22.23.4 · darwin · arm64 · CPU · Transformers.js 4.3.2 · q8 · 761b726dd34fb83930e26aab4e9ac3899aa1fa78

Carga en ms 1624.5 · Índice en ms 125.3

| Método | Aciertos /40 | Bloqueos /10 | Falsos bloqueos | p50 ms | p95 ms | USD API/acierto |
|---|---:|---:|---:|---:|---:|---:|
| palabras | 20 | 10 | 19 | 0.03 | 0.11 | 0 |
| sinonimos | 35 | 10 | 5 | 0.03 | 0.04 | 0 |
| hibrido | 37 | 10 | 2 | 4.70 | 37.39 | 0 |

Consultas calientes. Gasto de API total USD 0. Cómputo local sin estimar.

Salida 0 · Críticos 0 · Diferencia con palabras 17 · Diferencia con sinónimos 2

Ganancias frente a sinónimos Q11, Q15 · Pérdidas ninguna

Coseno descriptivo RC-0001 frente a RC-0002 = 1.0000. Al quitar las medidas y el tipo, ambos textos quedan iguales. El filtro separa 35 de 35+5.

Validar tiempos con un distribuidor.

## Lectura de resultados

El buscador híbrido recuperó la referencia esperada en 37 de 40 consultas (92,5 %) entre las tres primeras posiciones. Ganó dos consultas frente al diccionario y 17 frente a palabras. En Q23 y Q31 se abstuvo. En Q27 mostró otra referencia con las mismas medidas. Es un fallo de recuperación que importa al vendedor, aunque preserve el voltaje y la capacidad.

La [primera medición](primera-medicion.md) obtuvo 31/40 y activó el bloqueo. Después se amplió el vocabulario con las descripciones del catálogo y ejemplos de desarrollo. Se conservaron las consultas, la clave, los pesos, el corte de similitud y las condiciones de aceptación. **La segunda medición es una prueba de regresión sobre los mismos datos sintéticos.** El rendimiento con consultas nuevas y el tiempo ahorrado en mostrador siguen sin medirse.

Las 50 consultas se ejecutaron con cada método. El p50 y el p95 corresponden a las posiciones 25 y 48 de 50 tiempos ordenados, con el modelo caliente. Son mediciones locales del motor, sin interfaz ni transferencia del CSV. La latencia varía con la carga del equipo. Para decidir si compensa mantener E5, comparar ambos métodos sobre un catálogo autorizado con consultas reales nuevas.

## Verificaciones locales

- Las 29 pruebas de Node pasaron. El control independiente bloqueó una fila de 370 V insertada en tercera posición para 440 V aun cuando la primera era correcta. Una reserva incompleta produjo salida 2.
- E5 generó 384 componentes con las descargas deshabilitadas. La preparación validó los archivos y ejecutó una inferencia real.
- En Chromium, a 1360 y 390 px, la consulta incompleta pidió voltaje. Con 35 µF apareció RC-0001 y con 35+5 µF apareció RC-0002. El código RC-0001 con 370 V produjo cero tarjetas. Se comprobó la carga local, el retorno al ejemplo y la invalidación de respuestas antiguas.
- La copia limpia reinstaló las dependencias y descargó la misma revisión del modelo. Con el motor final las dos copias produjeron las mismas 150 respuestas, incluidos orden y puntuaciones. Se excluyó únicamente la duración al comparar.
- La tabla refleja la ejecución local. El [flujo de GitHub Actions](../.github/workflows/check.yml) repite la evaluación con E5 y las pruebas de navegador en Ubuntu.
