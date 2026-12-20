# Repuesto Correcto

[Español](README.md) · [Evaluation report](docs/aceptacion.md) · [Sample CSV](data/demo.csv) · [Mobile view](docs/movil.png)

A parts counter assistant for Spanish-language capacitor searches. It checks the requested part number, capacitance and voltage first, then ranks up to three catalog rows. The interface shows the original description, source record and reason for each suggestion. Missing details trigger a clarification.

![Local search showing the source record for a 35 µF capacitor](docs/mostrador.png)

## Run locally

Use Node.js 22.14+ and npm. First-time setup downloads dependencies and approximately 144 MiB of model files. Each file is verified against a pinned SHA-256 digest. Search runs locally without an API key.

```sh
npm ci
npm run model
npm start
```

Open [127.0.0.1:4320](http://127.0.0.1:4320). To skip the model download, select **Palabras** or **Sinónimos**. Stop the server with Ctrl+C.

| Input | Expected behavior |
| --- | --- |
| `capacitor de 35` | Ask for voltage and clear previous results |
| `capacitor de 35 440 V ovalado` | RC-0001, record 2 |
| `capacitor de 35 + 5 440 V ovalado` | RC-0002, record 3 |
| `RC-0001 370 V` | Reject conflicting voltage |
| `35 µF 440 V oval` | Switch methods and search again to see how synonyms affect retrieval |

The example uses 100 synthetic products. Upload a UTF-8 CSV up to 64 KiB with 1–100 rows and the exact header below. Use unique `RC-` codes followed by four digits, positive whole numbers and ordered pairs for dual capacitance.

```csv
sku,descripcion,capacidad_uf,voltaje_v
RC-0001,Capacitor simple cuerpo ovalado,35,440
RC-0002,Capacitor doble cuerpo ovalado,35+5,440
```

Files go to the local Node process. It stores passage embeddings in a bounded memory cache and does not write user queries or uploads to disk. A person must verify equipment compatibility. Pricing, stock and installation advice are outside the pilot.

## Retrieval and verification

All three methods use the same [constraints](src/filter.mjs). The baseline scores token sets with Dice similarity. The second method normalizes terms with a [local dictionary](src/lexicon.mjs). Hybrid retrieval combines that score (45%) with E5 cosine similarity (55%). With no lexical match, cosine must reach 0.84. The [model adapter](src/model.mjs) produces normalized 384-dimensional vectors on CPU. Scores are not probabilities.

```sh
npm test
npx playwright install chromium
npm run test:ui
npm run test:offline
npm run test:demo
npm run check
```

The first two test suites run without the model. The last three commands require a prepared local E5 model. The browser walkthrough covers desktop, mobile, custom CSVs and stale or conflicting results.

The [gate](src/gate.mjs) checks all positions. Hybrid search must recover at least 36/40 target SKUs in the top three and beat literal search by four hits. Each method must block all ten conflicts with zero critical errors. Exit codes are 0 for success, 1 for a failed target and 2 for invalid evidence. Inspect `runs/result.json` and `runs/repeticion.md`. These are synthetic regression tests. A distributor trial with fresh queries is needed to assess field performance.

[First run](docs/primera-medicion.md) · [Implementation plan](docs/superpowers/plans/2026-12-20-repuesto-correcto.md) · [Credits](docs/origen.md)
