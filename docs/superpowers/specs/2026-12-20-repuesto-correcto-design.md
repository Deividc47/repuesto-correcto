# Repuesto Correcto · Diseño del primer piloto

20 de diciembre de 2026 · Proyecto 04 del portafolio de IA para República Dominicana

## Una consulta de mostrador

Un vendedor de climatización escucha «dame el capacitor de 35». La pantalla pregunta por el voltaje. Al añadir «440 V, cuerpo ovalado», el vendedor ve hasta tres referencias del CSV con su descripción original, capacidad, voltaje, fila y motivo de selección. Puede comprobar de dónde salió cada dato antes de decidir.

**Hipótesis.** Con descripciones informales, la búsqueda híbrida recuperará más referencias correctas que las palabras solas. El valor incremental de los embeddings se mide también frente a un diccionario pequeño. Un empate con el diccionario favorece la opción más simple para una futura prueba comercial.

**Alcance elegido.** Demo web local independiente, una familia de productos, 100 capacitores ficticios simples y dobles. Limitar la familia permite probar la diferencia entre `35` y `35+5` sin mezclar magnitudes. El resultado identifica filas del catálogo. La compatibilidad con un equipo queda a cargo de una persona. Quedan fuera instalación, precios, stock, sustituciones, voz, OCR, pedidos y conexión con Alcance.

## Contrato de la demo

CSV UTF-8 de una a cien filas, cabecera fija, ejemplo sintético incluido y opción de reemplazarlo desde el equipo. Conservar la descripción para mostrarla y el número de registro contando la cabecera como 1.

```csv
sku,descripcion,capacidad_uf,voltaje_v
RC-0001,Capacitor simple cuerpo ovalado,35,440
RC-0002,Capacitor doble cuerpo ovalado,35+5,440
RC-0003,Capacitor simple cuerpo ovalado,35,370
```

| Entrada sobre el ejemplo | Qué debe ver el vendedor |
| --- | --- |
| capacitor de 35 440 V ovalado | RC-0001 con las dos cifras y registro 2 |
| capacitor de 35 + 5 µF 440 V ovalado | RC-0002, nunca RC-0001 |
| capacitor de 35 | Pregunta por voltaje y cero fichas |
| RC-0001 | Una referencia exacta con los atributos de su fila |
| RC-0001 370 V | Conflicto con la referencia y cero fichas |
| capacitor 40 µF 440 V | Sin coincidencias, sin aproximaciones numéricas |
| 35 µF 370 V o 440 V | Aclarar el voltaje antes de buscar |

- **Importación.** SKU del piloto `RC-` y cuatro dígitos, sin distinguir mayúsculas. Conservar guion y ceros. Capacidad de uno o dos enteros positivos en µF y voltaje entero positivo en V. Rechazar el archivo completo si falla la estructura, hay duplicados o falta un dato. Explicar el error y señalar el registro cuando se conozca. Invalidar la búsqueda anterior.
- **Lectura.** Aceptar espacios alrededor de `+`, `uF`, `µF` y `μF`. Un valor sin unidad solo vale como capacidad en el patrón «capacitor de 35» o «capacitor de 35 + 5». No sumar, intercambiar componentes, redondear ni aproximar códigos. Ante una cifra sobrante, unidad dudosa, dos valores en conflicto o formato no admitido, pedir precisión. Un SKU exacto puede bastar, pero debe respetar cada atributo declarado.
- **Decisión.** Estados visibles `aclarar`, `sin_coincidencias` y `candidatos`. Un código desconocido o un filtro sin filas termina la consulta. Ante una contradicción entre referencia y datos, mostrar el motivo. Cuando solo hay cifras válidas y quedan más de tres filas, pedir un descriptor. Hasta tres filas inequívocamente filtradas pueden mostrarse como coincidencias de atributos. Si hay descriptor, exigir evidencia textual o semántica suficiente. Una consulta siguiente o un cambio de catálogo borra de inmediato las fichas previas.

## Diseño técnico

1. Node.js 22 sirve la interfaz y el CSV de ejemplo en `127.0.0.1`. El navegador envía CSV y consulta solo al proceso local. Validar origen, tamaño y tipo. Usar texto plano al mostrar datos. Sin almacenamiento de consultas ni envío a terceros.
2. El núcleo puro interpreta la consulta, valida el catálogo y aplica igualdad estricta en todos los atributos declarados. Solo esas filas pasan al ordenamiento. Los tres métodos comparten la misma decisión previa y los mismos desempates por SKU.
3. Comparar palabras normalizadas, palabras con sinónimos y una combinación de esta última señal con similitud coseno. Separar los números, el código y los términos genéricos del texto que se puntúa. Comparación exhaustiva en memoria. Mostrar el método y el motivo, sin presentar similitud como probabilidad. Fijar pesos y umbral en desarrollo antes de abrir la reserva.
4. Usar [multilingual-e5-small en ONNX](https://huggingface.co/Xenova/multilingual-e5-small/tree/main/onnx) con Transformers.js en CPU. Los prefijos `query: ` y `passage: ` y los vectores normalizados de 384 dimensiones siguen la [ficha de E5](https://huggingface.co/intfloat/multilingual-e5-small). Preparación explícita, versión fijada y caché local. Si faltan archivos, ofrecer los modos léxicos con aviso. La evaluación híbrida exige el modelo real.
5. La vista diferencia carga, error, aclaración, ausencia y resultado. El orden de llegada de las respuestas jamás debe sustituir la consulta más reciente. Las pruebas cubren escritorio y móvil.

## Qué se aprovecha

| Proyecto y revisión | Aplicación concreta | Límite |
| --- | --- | --- |
| Orbit API · `693d3458` | Reutilizar `src/read-csv.mjs` con prueba de procedencia. Adaptar el cálculo de percentiles | Validar después esquema y duplicados de repuestos |
| Alcance Voz · `f3ede9d4` | Adaptar preparación local bajo demanda de `speech.mjs` y las dudas explícitas de `public/review.mjs` | E5 sustituye la tarea de transcripción. Revisar el vocabulario de esta familia por separado |
| Orbit Eval · `fbc97ebe` | Adaptar validación de IDs completos y códigos de salida de `scripts/check.mjs` | Evaluar listas ordenadas y atributos, sin juez generativo |
| Pliego al Día · `474d1111` | Adaptar servidor local, invalidación de respuestas, prueba de navegador y bloqueo de errores críticos | Añadir rutas JSON locales y verificar las tarjetas que realmente se muestran |

Las copias y adaptaciones quedan dentro del proyecto con procedencia documentada. La instalación final debe funcionar sin los cuatro repositorios vecinos.

## Cómo decidir

Reservar 50 consultas distintas de los ejemplos de desarrollo. Congelar catálogo, consultas y respuestas esperadas antes de ajustar el buscador. Dar a cada consulta positiva un SKU válido y a cada negativa una razón comprobable. Incluir grupos de más de tres filas con idénticas cifras, lenguaje informal, distractores y referencias exactas. Evitar consultas con más de una respuesta igualmente defendible. Separar las aclaraciones en pruebas de desarrollo.

| Control | Criterio previo a cualquier afirmación de éxito |
| --- | --- |
| Recuperación híbrida | SKU esperado entre los tres primeros en al menos 36 de 40 positivas |
| Ganancia neta | Al menos cuatro aciertos más que palabras en las mismas 40 |
| Incompatibles | 10 de 10 sin coincidencias en cada método. Una aclaración no cuenta como bloqueo correcto |
| Errores críticos | Cero filas incompatibles, ajenas al CSV, repetidas, inventadas o con atributos alterados en cualquier posición |
| Valor del modelo | Informar diferencia frente a sinónimos, regresiones por consulta y latencia. Si empata o pierde, preferir el diccionario para la siguiente prueba |

Registrar versiones, aciertos, falsos bloqueos, mediana y p95 de consultas calientes, arranque por separado y costo de API por acierto. El cómputo local se declara sin estimar. Si faltan consultas, falta el modelo o se altera la reserva, la evaluación queda inválida. Demostrar el bloqueo introduciendo una fila incorrecta en el tercer puesto de una copia de prueba.

La salida del piloto es una demo reproducible, pruebas y una tabla de resultados observados, incluso si el modelo pierde. Una prueba posterior con un distribuidor deberá comparar tiempo de búsqueda y errores con su propio catálogo antes de integrar el flujo comercial.
