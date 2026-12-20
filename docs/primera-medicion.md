# Evaluación sintética de Repuesto Correcto

Motor en 3c06d625356551c66e81fc8e2980ed548621caf6 · v22.23.4 · darwin · arm64 · CPU · Transformers.js 4.3.2 · q8 · 761b726dd34fb83930e26aab4e9ac3899aa1fa78

Carga en ms 1445.0 · Índice en ms 35.7

| Método | Aciertos /40 | Bloqueos /10 | Falsos bloqueos | p50 ms | p95 ms | USD API/acierto |
|---|---:|---:|---:|---:|---:|---:|
| palabras | 20 | 10 | 19 | 0.03 | 0.17 | 0 |
| sinonimos | 26 | 10 | 13 | 0.03 | 0.06 | 0 |
| hibrido | 31 | 10 | 7 | 2.85 | 15.26 | 0 |

Consultas calientes. Gasto de API total USD 0. Cómputo local sin estimar.

Salida 1 · Críticos 0 · Diferencia con palabras 11 · Diferencia con sinónimos 5

Ganancias frente a sinónimos Q10, Q11, Q14, Q15, Q38 · Pérdidas ninguna

Coseno descriptivo RC-0001 frente a RC-0002 = 1.0000. Al quitar las medidas y el tipo, ambos textos quedan iguales. El filtro separa 35 de 35+5.

Revisar fallos con datos nuevos.

Se conserva esta medición inicial como evidencia del bloqueo por recuperación insuficiente. La [medición posterior](aceptacion.md) reutiliza las mismas 50 consultas como prueba de regresión.
