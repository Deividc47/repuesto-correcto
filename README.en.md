# Repuesto Correcto

## Web pilot 1.0

[Try in English](https://repuesto-correcto-dc.vercel.app/?lang=en) · [Demo en español](https://repuesto-correcto-dc.vercel.app/?lang=es) · [Open in the Orbi Suite service case](https://orbi-suite-dc.vercel.app/tools/repuesto-correcto/?lang=en)

Search for “35 µF 440 V oval” and check RC-0001 in the CSV. Conflicting part numbers or missing ratings need review. The browser uses filters and synonyms. The semantic model remains local.

Use fictional data. Each domain keeps its own results in the browser. To combine all six summaries and download the case as JSON, open the tool inside Orbi Suite.

Build with Node.js 22.23.4, `npm ci` and `npm run build:web`. Deploy only `dist-web/`. Run `npm test` to verify the rules. The guide below covers the full local installation.

<img src="docs/web-1-en.png" alt="Repuesto Correcto web pilot" width="340">

[![GitHub Actions](https://github.com/Deividc47/repuesto-correcto/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/Deividc47/repuesto-correcto/actions/workflows/check.yml)

[Español](README.md) · [Evaluation report](docs/aceptacion.md) · [Sample CSV](data/demo.csv) · [Mobile view](docs/movil.png)

A parts counter assistant for Spanish-language capacitor searches. It checks the requested part number, capacitance and voltage first, then ranks up to three catalog rows. The interface shows the original description, source record and reason for each suggestion. Missing details trigger a clarification.

![Local search showing the source record for a 35 µF capacitor](docs/mostrador.png)

## What did semantic search add?

Each method searched 100 synthetic items using the same 40 positive queries and ten incompatible requests. A hit means the expected SKU appeared among the top three results.

| Method | Top-three hits | Positives with no results | Incompatible requests blocked |
| --- | ---: | ---: | ---: |
| Keywords | 20/40 (50%) | 19 | 10/10 |
| Synonyms | 35/40 (87.5%) | 5 | 10/10 |
| **Hybrid with E5** | **37/40 (92.5%)** | **2** | **10/10** |

The [first run](docs/primera-medicion.md) failed at 31/40. After expanding the dictionary, hybrid search recovered 17 more references than keywords and two more than synonyms. The [regression run](docs/aceptacion.md) reused the same queries. Hybrid search abstained twice and returned a different part with matching specifications once. Performance on fresh distributor queries remains unmeasured.

## Run locally

Use Node.js 22.14+ and npm. First-time setup downloads dependencies and approximately 144 MiB of model files. Each file is verified against a pinned SHA-256 digest. Search runs locally without an API key.

```sh
git clone https://github.com/Deividc47/repuesto-correcto.git
cd repuesto-correcto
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

With numbers and type removed, RC-0001 and RC-0002 share the same descriptive text. Their cosine similarity is 1.0. The structured filter distinguishes 35 µF from 35+5 µF before E5 scores the remaining rows.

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

The [GitHub Actions workflow](.github/workflows/check.yml) runs the real E5 model, Node tests and Chromium checks on pull requests to main. An incompatible third candidate blocks the change even if the first candidate is correct.

The [gate](src/gate.mjs) checks all positions. Hybrid search must recover at least 36/40 target SKUs in the top three and beat literal search by four hits. Each method must block all ten conflicts with zero critical errors. Exit codes are 0 for success, 1 for a failed target and 2 for invalid evidence. Inspect `runs/result.json` and `runs/repeticion.md`. These are synthetic regression tests. A distributor trial with fresh queries is needed to assess field performance.

[First run](docs/primera-medicion.md) · [Implementation plan](docs/superpowers/plans/2026-12-20-repuesto-correcto.md) · [Credits](docs/origen.md)
