# Repuesto Correcto

[English](README.en.md) · [Evaluación del piloto](docs/aceptacion.md) · [CSV de ejemplo](data/demo.csv) · [Vista móvil](docs/movil.png)

Un vendedor recibe el pedido «dame el capacitor de 35». ¿De qué voltaje? ¿Simple o doble? Este buscador de mostrador consulta un CSV local y muestra hasta tres referencias con sus medidas, descripción original, motivo y número de registro. Si faltan datos, pide una aclaración.

![Búsqueda local de un capacitor de 35 µF y 440 V con la referencia RC-0001](docs/mostrador.png)

## Probar en el equipo

Requiere Node.js 22.14+ y npm. La primera instalación descarga las dependencias y unos 144 MiB de archivos para E5. El modelo se guarda en `.models/` y se verifica por SHA-256. Las búsquedas funcionan sin conexión y sin claves de API.

```sh
npm ci
npm run model
npm start
```

Abrir [127.0.0.1:4320](http://127.0.0.1:4320). Para trabajar sin descargar E5, omitir `npm run model` y seleccionar **Palabras** o **Sinónimos**. Detener el servidor con Ctrl+C.

### Recorrido de mostrador

| Consulta | Qué comprobar |
| --- | --- |
| `capacitor de 35` | Pide el voltaje y retira las fichas anteriores |
| `capacitor de 35 440 V ovalado` | RC-0001 · 35 µF · registro 2 |
| `capacitor de 35 + 5 440 V ovalado` | RC-0002 · 35+5 µF · registro 3 |
| `RC-0001 370 V` | Bloquea el conflicto de voltaje |
| `35 µF 440 V oval` | Cambiar de método y volver a buscar para comparar el efecto de los sinónimos |

## Cargar otro catálogo

Archivo UTF-8 de hasta 64 KiB, entre 1 y 100 artículos, cabecera y orden exactos. Usar códigos únicos `RC-` seguidos por cuatro dígitos. Las medidas son enteros positivos. En la capacidad doble se conserva el orden de las cifras.

```csv
sku,descripcion,capacidad_uf,voltaje_v
RC-0001,Capacitor simple cuerpo ovalado,35,440
RC-0002,Capacitor doble cuerpo ovalado,35+5,440
```

El navegador entrega el archivo al proceso Node en la misma máquina. Las descripciones vectorizadas se conservan en memoria hasta cerrar el proceso o renovar la caché. El servidor no escribe consultas ni archivos de clientes en disco. El CSV incluido es ficticio.

## Cómo decide

1. [Importación](src/catalog.mjs) y [filtros](src/filter.mjs) separan las cifras del texto. Los requisitos técnicos se comprueban antes de ordenar. La forma abreviada sin unidad se admite en «capacitor de 35». Un SKU completo puede identificar una fila por sí solo.
2. [Búsqueda](src/search.mjs) compara conjuntos de palabras con el coeficiente Dice. El segundo método aplica un [léxico de mostrador](src/lexicon.mjs). El híbrido pondera esa señal al 45 % y el coseno de E5 al 55 %. Sin coincidencia léxica exige un coseno mínimo de 0,84.
3. [Transformers.js y E5](src/model.mjs) producen vectores normalizados de 384 componentes en CPU. Se recorren las filas elegibles en memoria. El SKU resuelve empates. La similitud expresa cercanía de texto y puede fallar con lenguaje ambiguo.

El piloto identifica filas. La decisión de compatibilidad corresponde a una persona. No valida equipos, disponibilidad ni precios. La siguiente prueba comercial requiere datos autorizados y medir el tiempo hasta encontrar la referencia correcta en mostrador.

## Verificar

```sh
npm test
npx playwright install chromium
npm run test:ui
npm run test:offline
npm run test:demo
npm run check
```

Las pruebas rápidas de Node y Chromium funcionan sin el modelo. Los últimos tres comandos requieren `npm run model`. La demo automatizada comprueba el modelo real en 1360 y 390 px, la sustitución del CSV y la ausencia de solicitudes externas del navegador. Las capturas se guardan en `runs/`.

El [evaluador](src/gate.mjs) contrasta **cada posición** con el catálogo y la clave. Exige al híbrido al menos 36 aciertos entre los tres primeros en 40 positivas y cuatro aciertos netos más que palabras. Los tres métodos deben bloquear 10/10 incompatibilidades con cero filas contradictorias. El código de salida es `0` si cumple, `1` si falla y `2` si la evidencia es inválida. El informe local se reproduce en `runs/result.json` y `runs/repeticion.md`.

[Diseño](docs/superpowers/specs/2026-12-20-repuesto-correcto-design.md) · [Plan y tareas](docs/superpowers/plans/2026-12-20-repuesto-correcto.md) · [Procedencia](docs/origen.md) · [Primera medición](docs/primera-medicion.md)
