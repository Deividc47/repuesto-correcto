# Procedencia del piloto

| Fuente | Qué se utilizó |
| --- | --- |
| Orbit API · `universal-api-tester@693d3458` | [Lector CSV](../src/read-csv.mjs) sin modificaciones, SHA-256 `e2b526e2352835836a3f7d1cdaf069a9aedda757b8ddf46ff09e6ce1dae38370`. Se adaptó el cálculo de percentiles |
| Alcance Voz · `f3ede9d4` | Carga explícita, reintento tras error y manejo de dudas. La transcripción no forma parte del piloto |
| Orbit Eval · `fbc97ebe` | Controles de IDs y estados 0, 1 y 2. El comparador de posiciones se escribió para este catálogo |
| Pliego al Día · `474d1111` | Servidor de bucle local, cancelación y pruebas en navegador. Se adaptó la entrega de datos para una búsqueda por JSON |

El catálogo, las consultas y la clave se generaron con [un script reproducible](../scripts/fixtures.mjs). La interfaz y la ilustración de capacitores son propias de este piloto.

El [modelo base multilingual-e5-small](https://huggingface.co/intfloat/multilingual-e5-small) se usa mediante [su distribución ONNX de Xenova](https://huggingface.co/Xenova/multilingual-e5-small/commit/761b726dd34fb83930e26aab4e9ac3899aa1fa78). [Preparación local](../scripts/model.mjs) fija la revisión y verifica los cuatro archivos descargados. Transformers.js ejecuta la inferencia, con agrupación media y normalización. Los pesos quedan excluidos de Git.

Proyectos relacionados de Deivid Castillo en GitHub — [Orbit API](https://github.com/Deividc47/orbit-api-tester), [Alcance Voz](https://github.com/Deividc47/alcance-voz), [Orbit Eval](https://github.com/Deividc47/orbit-eval) y [Pliego al Día](https://github.com/Deividc47/pliego-diff-rd).
